import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "../_shared/cors.ts";
import { clientIp, isValidEmail, sha256 } from "../_shared/form-validation.ts";
import { getMicrosoftGraphToken, sendMicrosoftMail } from "../_shared/microsoft-graph.ts";
import { buildUnsubscribeConfirmation } from "../_shared/unsubscribe.ts";

// Công khai: khách nhập email ở trang /unsubscribe để ngừng nhận email Insights và lịch pháp lý.
// Câu trả lời luôn giống nhau dù email có trong danh sách hay không, để không ai dò được danh sách khách.
const SENDER = "infor@facs.vn";
const SENDER_NAME = "FACS";

declare const EdgeRuntime: { waitUntil(promise: Promise<unknown>): void };

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8" } });
}

async function sendConfirmation(email: string, siteUrl: string) {
  try {
    const mail = buildUnsubscribeConfirmation(siteUrl);
    await sendMicrosoftMail({
      accessToken: await getMicrosoftGraphToken(), senderEmail: SENDER, senderName: SENDER_NAME,
      subject: mail.subject, bodyHtml: mail.html, to: [{ mail_address: email }],
      replyTo: [{ mail_address: SENDER, name: SENDER_NAME }], dedupeKey: `facs-unsubscribe-${crypto.randomUUID()}`,
    });
  } catch (error) {
    // Khách đã được ngừng nhận; email báo chỉ là phần thêm.
    console.error("unsubscribe confirmation failed", error instanceof Error ? error.message : String(error));
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const siteUrl = (Deno.env.get("FACS_SITE_URL") || "https://facs.vn").trim();
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

  try {
    const body = await req.json().catch(() => ({}));
    if (body.website) return json({ ok: true }); // ô bẫy bot
    const email = String(body.email || "").trim().toLowerCase();
    if (!isValidEmail(email)) return json({ error: "Địa chỉ email chưa hợp lệ. / Invalid email address." }, 400);

    const { data: allowed, error: rateError } = await admin.rpc("check_form_submission_rate_limit", {
      p_ip_hash: await sha256(`unsubscribe:${clientIp(req)}:${serviceKey.slice(0, 24)}`), p_limit: 10, p_window_minutes: 60,
    });
    if (rateError) throw new Error(rateError.message);
    if (!allowed) return json({ error: "Bạn đã gửi quá nhiều lần. Vui lòng thử lại sau. / Too many requests, please try again later." }, 429);

    const { data: updated, error } = await admin.from("insight_email_audience")
      .update({ status: "unsubscribed", unsubscribed_at: new Date().toISOString() })
      .eq("email", email).eq("status", "subscribed").select("id");
    if (error) throw new Error(error.message);
    if (updated?.length) EdgeRuntime.waitUntil(sendConfirmation(email, siteUrl));
    return json({ ok: true });
  } catch (error) {
    console.error("unsubscribe failed", error instanceof Error ? error.message : String(error));
    return json({ error: "Không xử lý được yêu cầu. Vui lòng thử lại. / Request failed, please try again." }, 500);
  }
});
