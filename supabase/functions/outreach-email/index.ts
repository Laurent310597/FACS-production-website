// CMS > Sales > Tiếp cận DN mới: email giới thiệu dịch vụ tới doanh nghiệp mới thành lập, gửi từ hộp thư chung qua Microsoft 365
// (cùng ứng dụng Graph với email Insights / Contact / AR). Không có gì được gửi tự động: chỉ khi quản trị viên tick, bấm "Gửi" và xác nhận.
//
// Hai hành động công khai (không cần đăng nhập, xác thực bằng token HMAC trong link): unsubscribe_info, unsubscribe.
// Mọi hành động khác yêu cầu phiên đăng nhập CMS.
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "../_shared/cors.ts";
import { getMicrosoftGraphToken, getMicrosoftMailStatus, sendMicrosoftMail } from "../_shared/microsoft-graph.ts";
import {
  DEFAULT_OUTREACH_SETTINGS,
  DEFAULT_OUTREACH_TEMPLATE,
  type OutreachLead,
  type OutreachSettings,
  type OutreachTemplate,
  SAMPLE_LEAD,
  advertiserMissing,
  buildOutreachEmail,
  buildUnsubscribeConfirmEmail,
  cleanLead,
  cleanSettings,
  cleanTemplate,
  isEmail,
  maskEmail,
  splitEmails,
  unsubscribeToken,
  unsubscribeUrl,
  verifyUnsubscribeToken,
} from "../_shared/outreach.ts";

type AdminClient = ReturnType<typeof createClient<any>>;
type LeadRow = OutreachLead & { id: string; status: string };

const SEND_GAP_MS = 2100; // Exchange Online: tối đa ~30 email/phút mỗi hộp thư
// Hộp thư chung dùng để gửi và nhận phản hồi; trùng với email liên hệ trong nội dung email. Ứng dụng Graph đã được phép gửi trực tiếp từ contact@.
const SENDER = (Deno.env.get("OUTREACH_SENDER") || "contact@facs.vn").trim().toLowerCase();
// Bản gửi thử luôn đi tới hộp thư nội bộ cố định, không gửi ra ngoài.
const TEST_RECIPIENT = (Deno.env.get("OUTREACH_TEST_RECIPIENT") || "tunguyen@facs.vn").trim().toLowerCase();
// Khóa ký link hủy nhận. Nên đặt secret riêng; nếu chưa có thì dùng service role key (không bao giờ lộ ra ngoài).
const UNSUB_SECRET = (Deno.env.get("OUTREACH_UNSUBSCRIBE_SECRET") || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "").trim();

const LEAD_STATUS_MANUAL = new Set(["replied", "not_interested", "bounced"]);

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8" } });
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function requireAdmin(req: Request, admin: AdminClient) {
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
  if (!token) throw new Error("UNAUTHORIZED");
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) throw new Error("UNAUTHORIZED");
  // Đăng nhập chưa đủ: phải có trong danh sách quản trị CMS. Lỗi khi tra cứu cũng bị từ chối.
  const { data: member, error: memberError } = await admin.from("cms_admins").select("user_id").eq("user_id", data.user.id).maybeSingle();
  if (memberError || !member) throw new Error("UNAUTHORIZED");
  return data.user;
}

async function loadSettings(admin: AdminClient): Promise<OutreachSettings> {
  const { data, error } = await admin.from("outreach_settings").select("*").eq("id", 1).maybeSingle();
  if (error) throw new Error(error.message);
  const settings = { ...DEFAULT_OUTREACH_SETTINGS };
  if (data) {
    for (const key of Object.keys(DEFAULT_OUTREACH_SETTINGS) as (keyof OutreachSettings)[]) {
      if (data[key] !== null && data[key] !== undefined) (settings as Record<string, unknown>)[key] = data[key];
    }
  }
  return settings;
}

async function loadTemplate(admin: AdminClient, id: unknown): Promise<OutreachTemplate & { id: string }> {
  const { data, error } = await admin.from("outreach_templates").select("*").eq("id", String(id || "")).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Không tìm thấy mẫu email. Hãy chọn lại mẫu.");
  if (data.is_archived) throw new Error("Mẫu email này đã lưu trữ, hãy chọn mẫu khác.");
  return data;
}

async function sentToday(admin: AdminClient) {
  const { data, error } = await admin.rpc("outreach_sent_today");
  if (error) throw new Error(error.message);
  return Number(data || 0);
}

async function buildFor(lead: OutreachLead & { id?: string }, template: OutreachTemplate, settings: OutreachSettings, siteUrl: string) {
  const leadId = lead.id || "00000000-0000-0000-0000-000000000000";
  const url = unsubscribeUrl(siteUrl, leadId, await unsubscribeToken(leadId, UNSUB_SECRET));
  return buildOutreachEmail(lead, template, settings, { siteUrl, senderEmail: SENDER, unsubscribeUrl: url });
}

async function logSend(admin: AdminClient, row: Record<string, unknown>) {
  const { error } = await admin.from("outreach_sends").insert({ sender_email: SENDER, ...row });
  if (error) console.error("outreach_sends insert failed", error.message);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const siteUrl = (Deno.env.get("FACS_SITE_URL") || "https://facs.vn").replace(/\/$/, "");

  try {
    const body = await req.json().catch(() => ({}));
    const action = String(body.action || "");

    // ───────────── Công khai: trang /unsubscribe ─────────────
    if (action === "unsubscribe_info" || action === "unsubscribe") {
      const leadId = String(body.l || "");
      if (!UNSUB_SECRET || !(await verifyUnsubscribeToken(leadId, String(body.t || ""), UNSUB_SECRET))) {
        return json({ error: "Link không hợp lệ hoặc đã bị chỉnh sửa. / Invalid link." }, 400);
      }
      const { data: lead } = await admin.from("outreach_leads").select("id, company_name, email, status").eq("id", leadId).maybeSingle();
      if (!lead?.email) return json({ error: "Không tìm thấy thông tin đăng ký. / Record not found." }, 404);
      const { data: existing } = await admin.from("outreach_suppressions").select("reason").eq("email", lead.email).maybeSingle();
      const already = existing?.reason === "unsubscribed";
      if (action === "unsubscribe_info") return json({ company_name: lead.company_name, email: maskEmail(lead.email), unsubscribed: already });

      if (!already) {
        const { error: supError } = await admin.from("outreach_suppressions")
          .upsert({ email: lead.email, reason: "unsubscribed", source: `link:${lead.id}`, created_at: new Date().toISOString() });
        if (supError) throw new Error(supError.message);
        // Mọi doanh nghiệp dùng chung email này đều ngừng nhận.
        await admin.from("outreach_leads").update({ status: "unsubscribed" }).eq("email", lead.email);
        // NĐ 91 Điều 20: gửi ngay xác nhận đã nhận yêu cầu. Lỗi gửi xác nhận không làm hỏng việc hủy nhận.
        if (getMicrosoftMailStatus().connected) {
          try {
            const settings = await loadSettings(admin);
            const mail = buildUnsubscribeConfirmEmail(lead.company_name, settings, { siteUrl, senderEmail: SENDER });
            const sent = await sendMicrosoftMail({
              accessToken: await getMicrosoftGraphToken(), senderEmail: SENDER, senderName: settings.sender_name,
              subject: mail.subject, bodyHtml: mail.html, to: [{ mail_address: lead.email }], dedupeKey: `facs-outreach-unsub-${lead.id}`,
            });
            await logSend(admin, { lead_id: lead.id, delivery_type: "unsubscribe_confirm", to_email: lead.email, subject: mail.subject, status: "sent", message_id: sent.message_id });
          } catch (confirmError) {
            const message = confirmError instanceof Error ? confirmError.message : String(confirmError);
            await logSend(admin, { lead_id: lead.id, delivery_type: "unsubscribe_confirm", to_email: lead.email, subject: "Unsubscribe confirmation", status: "failed", error_message: message.slice(0, 2000) });
          }
        }
      }
      return json({ ok: true, company_name: lead.company_name, email: maskEmail(lead.email) });
    }

    // ───────────── Quản trị (cần đăng nhập CMS) ─────────────
    const user = await requireAdmin(req, admin);

    if (action === "status") {
      // Lần đầu dùng: tạo sẵn một mẫu email mặc định để có thứ chỉnh sửa.
      const { count } = await admin.from("outreach_templates").select("id", { count: "exact", head: true });
      if (!count) await admin.from("outreach_templates").insert({ ...DEFAULT_OUTREACH_TEMPLATE, created_by: user.id, updated_by: user.id });
      const settings = await loadSettings(admin);
      const today = await sentToday(admin);
      return json({
        ...getMicrosoftMailStatus(),
        sender: SENDER,
        sender_name: settings.sender_name,
        test_recipient: TEST_RECIPIENT,
        advertiser_warning: advertiserMissing(settings),
        daily_limit: settings.daily_limit,
        sent_today: today,
        remaining_today: Math.max(settings.daily_limit - today, 0),
        allow_personal_emails: settings.allow_personal_emails,
        unsubscribe_ready: Boolean(UNSUB_SECRET),
      });
    }

    if (action === "get_settings") return json({ settings: await loadSettings(admin), defaults: DEFAULT_OUTREACH_SETTINGS });

    if (action === "save_settings") {
      const cleaned = cleanSettings(body.settings || {});
      if (!cleaned.ok) return json({ error: cleaned.error }, 400);
      const { error } = await admin.from("outreach_settings")
        .upsert({ id: 1, ...cleaned.settings, updated_by: user.id, updated_at: new Date().toISOString() });
      if (error) throw new Error(error.message);
      return json({ settings: await loadSettings(admin) });
    }

    if (action === "save_template") {
      const cleaned = cleanTemplate(body.template || {});
      if (!cleaned.ok) return json({ error: cleaned.error }, 400);
      if (body.id) {
        const { data, error } = await admin.from("outreach_templates")
          .update({ ...cleaned.template, updated_by: user.id }).eq("id", String(body.id)).select("*").maybeSingle();
        if (error) throw new Error(error.message);
        if (!data) return json({ error: "Không tìm thấy mẫu email." }, 404);
        return json({ template: data });
      }
      const { data, error } = await admin.from("outreach_templates")
        .insert({ ...cleaned.template, created_by: user.id, updated_by: user.id }).select("*").single();
      if (error) throw new Error(error.message);
      return json({ template: data });
    }

    if (action === "archive_template") {
      const { error } = await admin.from("outreach_templates")
        .update({ is_archived: body.archived !== false, updated_by: user.id }).eq("id", String(body.id || ""));
      if (error) throw new Error(error.message);
      return json({ ok: true });
    }

    if (action === "import") {
      const input = Array.isArray(body.rows) ? body.rows : [];
      if (!input.length) return json({ error: "Không có dòng nào để nhập." }, 400);
      if (input.length > 1000) return json({ error: "Mỗi lần gửi tối đa 1000 dòng (trình duyệt tự chia nhỏ)." }, 400);
      let batchId = String(body.batch_id || "");
      if (!batchId) {
        const fileName = String(body.file_name || "").trim().slice(0, 300);
        const dataSource = String(body.data_source || "").trim().slice(0, 300);
        if (!fileName) return json({ error: "Thiếu tên file." }, 400);
        if (dataSource.length < 2) return json({ error: "Vui lòng ghi rõ nguồn dữ liệu (nhà cung cấp, số hợp đồng/hóa đơn mua dữ liệu)." }, 400);
        const { data, error } = await admin.from("outreach_import_batches")
          .insert({ file_name: fileName, data_source: dataSource, imported_by: user.id }).select("id").single();
        if (error) throw new Error(error.message);
        batchId = data.id;
      }
      const rows: OutreachLead[] = [];
      const rowErrors: { index: number; error: string }[] = [];
      input.forEach((item: Record<string, unknown>, index: number) => {
        const cleaned = cleanLead(item || {});
        if (cleaned.ok) rows.push(cleaned.lead);
        else rowErrors.push({ index, error: cleaned.error });
      });
      let result = { received: 0, inserted: 0, duplicates: 0 };
      if (rows.length) {
        const { data, error } = await admin.rpc("outreach_import_leads", { p_batch_id: batchId, p_rows: rows });
        if (error) throw new Error(error.message);
        result = data;
      }
      return json({ batch_id: batchId, ...result, invalid: rowErrors.length, row_errors: rowErrors.slice(0, 50) });
    }

    if (action === "set_status") {
      const ids = Array.isArray(body.ids) ? body.ids.filter((v: unknown) => typeof v === "string").slice(0, 500) : [];
      const status = String(body.status || "");
      if (!ids.length) return json({ error: "Chưa chọn dòng nào." }, 400);
      if (!LEAD_STATUS_MANUAL.has(status)) return json({ error: "Trạng thái không hợp lệ." }, 400);
      const { data, error } = await admin.from("outreach_leads").update({ status }).in("id", ids)
        .in("status", ["contacted", "replied", "not_interested", "failed", "skipped"]).select("id, email");
      if (error) throw new Error(error.message);
      // Email không tồn tại: đưa vào danh sách chặn để không ai gửi lại.
      if (status === "bounced") {
        const emails = [...new Set((data || []).map((r) => r.email).filter(Boolean))];
        if (emails.length) {
          await admin.from("outreach_suppressions")
            .upsert(emails.map((email) => ({ email, reason: "bounced", source: `cms:${user.email || user.id}` })), { onConflict: "email", ignoreDuplicates: true });
        }
      }
      return json({ updated: data?.length || 0 });
    }

    if (action === "save_note") {
      const { error } = await admin.from("outreach_leads")
        .update({ notes: String(body.notes || "").trim().slice(0, 4000) || null }).eq("id", String(body.id || ""));
      if (error) throw new Error(error.message);
      return json({ ok: true });
    }

    if (action === "add_suppressions") {
      const emails = splitEmails(body.emails).filter(isEmail).slice(0, 2000);
      if (!emails.length) return json({ error: "Không có email hợp lệ." }, 400);
      const { error } = await admin.from("outreach_suppressions")
        .upsert(emails.map((email) => ({ email, reason: "manual", source: String(body.source || `cms:${user.email || user.id}`).slice(0, 300) })), { onConflict: "email", ignoreDuplicates: true });
      if (error) throw new Error(error.message);
      return json({ added: emails.length });
    }

    if (action === "remove_suppression") {
      // Chỉ gỡ được email FACS tự chặn. Email khách đã từ chối nhận thì không gỡ được (tôn trọng quyết định của khách).
      const { data, error } = await admin.from("outreach_suppressions").delete()
        .eq("email", String(body.email || "")).eq("reason", "manual").select("email");
      if (error) throw new Error(error.message);
      if (!data?.length) return json({ error: "Chỉ gỡ được email do FACS tự chặn. Email khách đã từ chối nhận hoặc không tồn tại không gỡ được." }, 409);
      return json({ ok: true });
    }

    if (action === "preview") {
      const settings = await loadSettings(admin);
      let template: OutreachTemplate;
      if (body.template) {
        const cleaned = cleanTemplate(body.template);
        if (!cleaned.ok) return json({ error: cleaned.error }, 400);
        template = cleaned.template;
      } else template = await loadTemplate(admin, body.template_id);
      let lead: OutreachLead & { id?: string } = SAMPLE_LEAD;
      if (body.lead_id) {
        const { data } = await admin.from("outreach_leads").select("*").eq("id", String(body.lead_id)).maybeSingle();
        if (data) lead = data;
      }
      const mail = await buildFor(lead, template, settings, siteUrl);
      return json({ ...mail, to: lead.email || null, advertiser_warning: advertiserMissing(settings) });
    }

    if (action === "test") {
      if (!getMicrosoftMailStatus().connected) return json({ error: "Chưa cấu hình Microsoft 365 trên Supabase." }, 400);
      const settings = await loadSettings(admin);
      const template = body.template ? (() => {
        const cleaned = cleanTemplate(body.template);
        if (!cleaned.ok) throw new Error(cleaned.error);
        return cleaned.template;
      })() : await loadTemplate(admin, body.template_id);
      let lead: OutreachLead & { id?: string } = SAMPLE_LEAD;
      if (body.lead_id) {
        const { data } = await admin.from("outreach_leads").select("*").eq("id", String(body.lead_id)).maybeSingle();
        if (data) lead = data;
      }
      const mail = await buildFor(lead, template, settings, siteUrl);
      const subject = `[THỬ] ${mail.subject}`;
      try {
        const sent = await sendMicrosoftMail({
          accessToken: await getMicrosoftGraphToken(), senderEmail: SENDER, senderName: settings.sender_name,
          subject, bodyHtml: mail.html, to: [{ mail_address: TEST_RECIPIENT }], replyTo: [{ mail_address: SENDER }],
          dedupeKey: `facs-outreach-test-${crypto.randomUUID()}`,
        });
        await logSend(admin, { delivery_type: "test", template_id: (template as { id?: string }).id || null, to_email: TEST_RECIPIENT, subject, status: "sent", message_id: sent.message_id, sent_by: user.id });
      } catch (testError) {
        const message = testError instanceof Error ? testError.message : String(testError);
        if (/Mail\.Send failed \(403\)/.test(message)) throw new Error(`Microsoft 365 chưa cho ứng dụng gửi từ ${SENDER}. Đổi secret OUTREACH_SENDER sang hộp thư đã được phép (vd. contact@facs.vn) hoặc nhờ quản trị viên cấp quyền. (${message})`);
        throw testError;
      }
      return json({ sent_to: TEST_RECIPIENT, sender: SENDER });
    }

    if (action === "send") {
      const ids = Array.isArray(body.ids) ? body.ids.filter((v: unknown) => typeof v === "string").slice(0, 10) : [];
      if (!ids.length) return json({ error: "Chưa chọn doanh nghiệp nào để gửi." }, 400);
      if (!getMicrosoftMailStatus().connected) return json({ error: "Chưa cấu hình Microsoft 365 trên Supabase." }, 400);
      if (!UNSUB_SECRET) return json({ error: "Thiếu khóa ký link hủy nhận (OUTREACH_UNSUBSCRIBE_SECRET)." }, 400);
      const settings = await loadSettings(admin);
      const missing = advertiserMissing(settings);
      if (missing) return json({ error: missing }, 400);
      const template = await loadTemplate(admin, body.template_id);

      const { data: claimed, error: claimError } = await admin.rpc("outreach_claim_leads", { p_ids: ids });
      if (claimError) throw new Error(claimError.message);
      const rows = (claimed || []) as LeadRow[];
      const token = rows.length ? await getMicrosoftGraphToken() : "";
      const results: { id: string; status: "sent" | "failed" | "skipped"; error?: string }[] = [];
      const emailsThisRun = new Set<string>();

      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        const to = String(row.email || "").toLowerCase();
        if (emailsThisRun.has(to)) {
          await admin.from("outreach_leads").update({ status: "skipped", last_error: "Cùng email với một doanh nghiệp khác trong lượt gửi này." }).eq("id", row.id);
          results.push({ id: row.id, status: "skipped" });
          continue;
        }
        emailsThisRun.add(to);
        if (i > 0) await sleep(SEND_GAP_MS);
        const mail = await buildFor(row, template, settings, siteUrl);
        try {
          const sent = await sendMicrosoftMail({
            accessToken: token, senderEmail: SENDER, senderName: settings.sender_name,
            subject: mail.subject, bodyHtml: mail.html,
            to: [{ mail_address: to, name: row.representative || row.company_name }],
            replyTo: [{ mail_address: SENDER }],
            dedupeKey: `facs-outreach-${row.id}`,
          });
          await admin.from("outreach_leads").update({
            status: "contacted", contacted_at: new Date().toISOString(), last_template_id: template.id, last_message_id: sent.message_id, last_error: null,
          }).eq("id", row.id);
          await logSend(admin, { lead_id: row.id, template_id: template.id, to_email: to, subject: mail.subject, status: "sent", message_id: sent.message_id, sent_by: user.id });
          results.push({ id: row.id, status: "sent" });
        } catch (sendError) {
          const message = (sendError instanceof Error ? sendError.message : String(sendError)).slice(0, 2000);
          await admin.from("outreach_leads").update({ status: "failed", last_error: message }).eq("id", row.id);
          await logSend(admin, { lead_id: row.id, template_id: template.id, to_email: to, subject: mail.subject, status: "failed", error_message: message, sent_by: user.id });
          results.push({ id: row.id, status: "failed", error: message });
        }
      }
      const handled = new Set(rows.map((r) => r.id));
      const notClaimed = ids.filter((id: string) => !handled.has(id));
      const today = await sentToday(admin);
      return json({ results, not_claimed: notClaimed, sent_today: today, remaining_today: Math.max(settings.daily_limit - today, 0) });
    }

    return json({ error: "Hành động không hợp lệ." }, 400);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message === "UNAUTHORIZED") return json({ error: "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại." }, 401);
    return json({ error: message }, 500);
  }
});
