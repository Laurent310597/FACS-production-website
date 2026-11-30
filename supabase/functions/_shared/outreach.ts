// CMS > Sales > Tiếp cận DN mới: email giới thiệu dịch vụ tới doanh nghiệp mới thành lập.
// Hàm thuần (không gọi mạng) để kiểm thử được: npm run qa:outreach
// Giao diện email giống Insights / AR: logo FACS, khung trắng viền xanh, song ngữ Việt – Anh, chữ ký FACS.
//
// Tuân thủ Nghị định 91/2020/NĐ-CP (thư điện tử quảng cáo):
//   • Điều 18: nhãn [QC] hoặc [AD] ở vị trí đầu tiên của tiêu đề → ensureAdLabel() tự thêm nếu thiếu.
//   • Điều 19: thông tin người quảng cáo (tên, điện thoại, email, địa chỉ, website) → chân email.
//   • Điều 20: chức năng từ chối nhận + xác nhận ngay khi nhận yêu cầu → link hủy nhận + email xác nhận.

const EMAIL_RE = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[A-Za-z]{2,}$/;

export function isEmail(value: unknown): value is string {
  return typeof value === "string" && value.length <= 254 && EMAIL_RE.test(value);
}

/** Tách "a@x.com; b@y.com, c@z.com" thành danh sách email (chữ thường, bỏ trùng). */
export function splitEmails(value: unknown): string[] {
  const list = Array.isArray(value) ? value : String(value ?? "").split(/[;,\s]+/);
  return [...new Set(list.map((v) => String(v).trim().toLowerCase()).filter(Boolean))];
}

export function fill(template: string, vars: Record<string, string>) {
  return template.replace(/\{\{\s*(\w+)\s*\}\}/g, (match, key) => (key in vars ? vars[key] : match));
}

// ───────────── Kiểu dữ liệu ─────────────

export type OutreachSettings = {
  advertiser_name: string;
  advertiser_address: string;
  advertiser_phone: string;
  advertiser_website: string;
  sender_name: string;
  daily_limit: number;
  allow_personal_emails: boolean;
};

export type OutreachTemplate = {
  id?: string;
  name: string;
  subject: string;
  body_vi: string;
  body_en: string;
};

export type OutreachLead = {
  id?: string;
  company_name: string;
  tax_code?: string | null;
  founded_date?: string | null;
  representative?: string | null;
  email?: string | null;
  email_kind?: "business" | "personal" | "none";
  phone?: string | null;
  address?: string | null;
  province?: string | null;
  industry?: string | null;
};

export const DEFAULT_OUTREACH_SETTINGS: OutreachSettings = {
  advertiser_name: "CÔNG TY TNHH FACS (VIỆT NAM)",
  advertiser_address: "",
  advertiser_phone: "(+84) 972 798 424",
  advertiser_website: "https://facs.vn",
  sender_name: "FACS Vietnam",
  daily_limit: 80,
  allow_personal_emails: false,
};

/** Mẫu mặc định: chúc mừng + những việc cần làm sau thành lập + giới thiệu FACS. Phần tiếng Anh dịch đầy đủ, cùng cấu trúc với tiếng Việt. */
export const DEFAULT_OUTREACH_TEMPLATE: OutreachTemplate = {
  name: "Chúc mừng thành lập + việc cần làm + giới thiệu FACS",
  subject: "[QC] Chúc mừng {{company_name}} thành lập – Những việc cần làm ban đầu | FACS",
  body_vi: "Kính gửi {{representative}},\n\nFACS xin chúc mừng {{company_name}} vừa chính thức thành lập. Chúc Quý Công ty có một khởi đầu thuận lợi và phát triển bền vững!\n\nGiai đoạn đầu sau khi nhận Giấy chứng nhận đăng ký doanh nghiệp, Quý Công ty cần hoàn thành một số công việc quan trọng để vận hành đúng quy định và tránh rủi ro bị xử phạt:\n\n1. Hồ sơ khai thuế ban đầu: đăng ký phương pháp tính thuế giá trị gia tăng, xác định kỳ kê khai thuế, đăng ký sử dụng hóa đơn điện tử trước khi xuất hóa đơn đầu tiên và nộp các tờ khai thuế đúng hạn ngay từ kỳ đầu tiên.\n2. Tổ chức hệ thống và bộ máy kế toán: lựa chọn chế độ kế toán và phần mềm kế toán phù hợp; bổ nhiệm kế toán trưởng hoặc người phụ trách kế toán (hoặc thuê dịch vụ kế toán); thiết lập quy trình lập, luân chuyển và lưu trữ chứng từ ngay từ những giao dịch đầu tiên.\n3. Lao động và bảo hiểm: ký hợp đồng lao động, đăng ký bảo hiểm xã hội bắt buộc và khai báo tình hình sử dụng lao động khi tuyển dụng nhân viên đầu tiên.\n4. Các thủ tục hành chính khác: treo biển hiệu tại trụ sở chính, mở tài khoản ngân hàng doanh nghiệp, đăng ký chữ ký số và nộp thuế điện tử, góp đủ vốn điều lệ trong thời hạn 90 ngày kể từ ngày được cấp Giấy chứng nhận đăng ký doanh nghiệp.\n\nVề FACS: FACS là đơn vị tư vấn tài chính, pháp lý và vận hành dành cho doanh nghiệp tại Việt Nam. Chúng tôi đồng hành cùng doanh nghiệp ngay từ ngày đầu thành lập với các dịch vụ:\n• Kế toán và báo cáo tài chính\n• Tuân thủ và tư vấn thuế\n• Tính lương và tuân thủ lao động\n• Tư vấn pháp lý doanh nghiệp\n• Tư vấn quản trị doanh nghiệp và đào tạo nội bộ\n• Kiểm toán và hỗ trợ kiểm toán\n• Tư vấn và triển khai hệ thống ERP\n\nFACS rất mong có dịp gặp gỡ Anh/Chị để trao đổi về kế hoạch kinh doanh của Quý Công ty và hỗ trợ Quý Công ty thực hiện những bước đầu tiên trong hành trình kinh doanh. Anh/Chị chỉ cần phản hồi email này hoặc liên hệ FACS qua email contact@facs.vn, hotline (+84) 972 798 424 để sắp xếp một buổi trao đổi vào thời gian thuận tiện. Thông tin chi tiết về các dịch vụ của FACS có tại https://facs.vn/services.",
  body_en: "Dear {{representative}},\n\nFACS would like to congratulate {{company_name}} on its official establishment. We wish your company a smooth start and sustainable growth!\n\nIn the early stage after receiving the Enterprise Registration Certificate, your company needs to complete several important tasks to operate in compliance with regulations and avoid the risk of penalties:\n\n1. Initial tax filings: register the value-added tax calculation method, determine the tax filing period, register for e-invoices before issuing the first invoice, and submit tax returns on time from the very first period.\n2. Setting up the accounting system and function: select a suitable accounting regime and accounting software; appoint a chief accountant or a person in charge of accounting (or engage an accounting service provider); establish procedures for preparing, circulating and archiving accounting documents from the very first transactions.\n3. Labor and insurance: sign labor contracts, register for compulsory social insurance and report on labor usage when hiring the first employee.\n4. Other administrative procedures: put up the company signboard at the head office, open a corporate bank account, register a digital signature and electronic tax payment, and fully contribute the charter capital within 90 days from the date of issuance of the Enterprise Registration Certificate.\n\nAbout FACS: FACS is a financial, legal and operational consulting firm serving businesses in Vietnam. We support companies from their very first day of establishment with the following services:\n• Accounting and financial reporting\n• Tax compliance and advisory\n• Payroll and labor compliance\n• Corporate legal advisory\n• Corporate governance advisory and in-house training\n• Audit and audit support\n• ERP consulting and implementation\n\nFACS would welcome the opportunity to meet with you to discuss your company's business plans and to support your company through the first steps of its business journey. Simply reply to this email or contact FACS via email at contact@facs.vn or hotline (+84) 972 798 424 to arrange a meeting at your convenience. Further details about FACS's services are available at https://facs.vn/services.",
};

// ───────────── Kiểm tra dữ liệu ─────────────

/** Tên miền email miễn phí / cá nhân. Email doanh nghiệp mới thường là Gmail của giám đốc → dữ liệu cá nhân. */
export const PERSONAL_EMAIL_DOMAINS = new Set([
  "gmail.com", "googlemail.com", "yahoo.com", "yahoo.com.vn", "ymail.com", "rocketmail.com",
  "hotmail.com", "hotmail.com.vn", "outlook.com", "outlook.com.vn", "live.com", "msn.com",
  "icloud.com", "me.com", "mac.com", "aol.com", "proton.me", "protonmail.com", "zoho.com",
  "gmx.com", "mail.com", "yandex.com", "qq.com", "163.com", "126.com", "naver.com", "daum.net",
]);

export function emailKind(email: string | null | undefined): "business" | "personal" | "none" {
  if (!email || !isEmail(email)) return "none";
  const domain = email.split("@")[1].toLowerCase();
  return PERSONAL_EMAIL_DOMAINS.has(domain) ? "personal" : "business";
}

const pad = (n: number) => String(n).padStart(2, "0");

/** Đọc ngày thành lập: Date, số ngày Excel, "dd/mm/yyyy", "dd-mm-yyyy", "yyyy-mm-dd". Trả về "yyyy-mm-dd" hoặc null. */
export function parseDate(value: unknown): string | null {
  if (value === null || value === undefined || value === "") return null;
  let y: number, m: number, d: number;
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;
    y = value.getFullYear(); m = value.getMonth() + 1; d = value.getDate();
  } else if (typeof value === "number") {
    if (value < 20000 || value > 80000) return null; // số ngày Excel (khoảng 1954–2119)
    const date = new Date(Date.UTC(1899, 11, 30) + Math.round(value) * 86400000);
    y = date.getUTCFullYear(); m = date.getUTCMonth() + 1; d = date.getUTCDate();
  } else {
    const text = String(value).trim();
    let match = text.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
    if (match) { y = +match[1]; m = +match[2]; d = +match[3]; }
    else {
      match = text.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
      if (!match) return null;
      d = +match[1]; m = +match[2]; y = +match[3];
    }
  }
  const check = new Date(Date.UTC(y, m - 1, d));
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== m - 1 || check.getUTCDate() !== d || y < 1950 || y > 2100) return null;
  return `${y}-${pad(m)}-${pad(d)}`;
}

export function formatDateVi(iso: string | null | undefined) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

const text = (value: unknown, max: number) => String(value ?? "").replace(/\s+/g, " ").trim().slice(0, max);

/** Chuẩn hóa một dòng doanh nghiệp. Ô email có nhiều địa chỉ thì lấy địa chỉ hợp lệ đầu tiên. */
export function cleanLead(input: Record<string, unknown>): { ok: true; lead: OutreachLead } | { ok: false; error: string } {
  const company_name = text(input.company_name, 300);
  if (!company_name) return { ok: false, error: "Thiếu tên doanh nghiệp." };
  const emails = splitEmails(input.email);
  const email = emails.find((e) => isEmail(e)) || null;
  if (emails.length && !email) return { ok: false, error: `Email không hợp lệ: ${emails[0]}` };
  const rawDate = input.founded_date;
  const founded_date = parseDate(rawDate);
  if (rawDate !== null && rawDate !== undefined && String(rawDate).trim() !== "" && !founded_date) {
    return { ok: false, error: `Ngày thành lập không đọc được: ${String(rawDate)}` };
  }
  return {
    ok: true,
    lead: {
      company_name,
      tax_code: text(input.tax_code, 30) || null,
      founded_date,
      representative: text(input.representative, 200) || null,
      email,
      email_kind: emailKind(email),
      phone: text(input.phone, 60) || null,
      address: text(input.address, 500) || null,
      province: text(input.province, 120) || null,
      industry: text(input.industry, 500) || null,
    },
  };
}

const SETTING_LIMITS = { advertiser_name: 300, advertiser_address: 500, advertiser_phone: 60, advertiser_website: 200, sender_name: 120 } as const;

export function cleanSettings(input: Record<string, unknown>): { ok: true; settings: OutreachSettings } | { ok: false; error: string } {
  const out = { ...DEFAULT_OUTREACH_SETTINGS };
  for (const key of Object.keys(SETTING_LIMITS) as (keyof typeof SETTING_LIMITS)[]) {
    const value = String(input[key] ?? "").trim();
    if (value.length > SETTING_LIMITS[key]) return { ok: false, error: `Mục "${key}" quá dài (tối đa ${SETTING_LIMITS[key]} ký tự).` };
    out[key] = value;
  }
  if (!out.advertiser_name || !out.sender_name) return { ok: false, error: "Tên công ty và tên người gửi không được để trống." };
  const limit = Number(input.daily_limit);
  if (!Number.isInteger(limit) || limit < 1 || limit > 500) return { ok: false, error: "Giới hạn mỗi ngày phải từ 1 đến 500 email." };
  out.daily_limit = limit;
  out.allow_personal_emails = input.allow_personal_emails === true;
  return { ok: true, settings: out };
}

/** NĐ 91/2020 Điều 19: email quảng cáo phải có đủ thông tin người quảng cáo. Thiếu thì chặn gửi. */
export function advertiserMissing(s: OutreachSettings): string | null {
  const missing = [
    [s.advertiser_name, "tên công ty"],
    [s.advertiser_address, "địa chỉ"],
    [s.advertiser_phone, "số điện thoại"],
    [s.advertiser_website, "website"],
  ].filter(([value]) => !String(value || "").trim()).map(([, label]) => label);
  return missing.length ? `Chưa điền thông tin người gửi quảng cáo (${missing.join(", ")}). Theo NĐ 91/2020 email quảng cáo phải có đủ thông tin này — điền ở mục Cài đặt.` : null;
}

/** NĐ 91/2020 Điều 18: nhãn [QC] hoặc [AD] đặt ở vị trí đầu tiên của tiêu đề. */
export function ensureAdLabel(subject: string) {
  const s = subject.trim();
  return /^\[(QC|AD)\]/i.test(s) ? s.replace(/^\[(qc|ad)\]/i, (m) => m.toUpperCase()) : `[QC] ${s}`;
}

export function cleanTemplate(input: Record<string, unknown>): { ok: true; template: OutreachTemplate } | { ok: false; error: string } {
  const name = String(input.name ?? "").trim();
  const subject = String(input.subject ?? "").trim();
  const body_vi = String(input.body_vi ?? "").trim();
  const body_en = String(input.body_en ?? "").trim();
  if (!name || name.length > 120) return { ok: false, error: "Tên mẫu bắt buộc, tối đa 120 ký tự." };
  if (!subject || subject.length > 290) return { ok: false, error: "Tiêu đề bắt buộc, tối đa 290 ký tự." };
  if (!body_vi || body_vi.length > 12000) return { ok: false, error: "Nội dung tiếng Việt bắt buộc, tối đa 12.000 ký tự." };
  if (body_en.length > 12000) return { ok: false, error: "Nội dung tiếng Anh tối đa 12.000 ký tự." };
  return { ok: true, template: { name, subject: ensureAdLabel(subject), body_vi, body_en } };
}

// ───────────── Token hủy nhận ─────────────

function base64url(bytes: Uint8Array) {
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** Token HMAC-SHA256 gắn với từng doanh nghiệp: người nhận chỉ hủy được email của chính mình. */
export async function unsubscribeToken(leadId: string, secret: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`facs-outreach-unsub:${leadId}`));
  return base64url(new Uint8Array(sig)).slice(0, 32);
}

export async function verifyUnsubscribeToken(leadId: string, token: string, secret: string) {
  if (!/^[0-9a-f-]{36}$/i.test(leadId) || typeof token !== "string" || token.length !== 32) return false;
  const expected = await unsubscribeToken(leadId, secret);
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ token.charCodeAt(i);
  return diff === 0;
}

export function unsubscribeUrl(siteUrl: string, leadId: string, token: string) {
  return `${siteUrl.replace(/\/$/, "")}/unsubscribe?l=${encodeURIComponent(leadId)}&t=${encodeURIComponent(token)}`;
}

/** "nguyenvana@gmail.com" → "ng•••••a@gmail.com" (hiện trên trang hủy nhận, không lộ đủ email). */
export function maskEmail(email: string) {
  const [user, domain] = email.split("@");
  if (!domain) return "•••";
  const head = user.slice(0, Math.min(2, user.length));
  const tail = user.length > 3 ? user.slice(-1) : "";
  return `${head}${"•".repeat(Math.max(3, user.length - head.length - tail.length))}${tail}@${domain}`;
}

// ───────────── Dựng email ─────────────

function escapeHtml(value: unknown) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

export function variables(lead: OutreachLead, lang: "vi" | "en"): Record<string, string> {
  const fallback = lang === "vi" ? "Ban Giám đốc" : "Sir/Madam";
  return {
    company_name: lead.company_name,
    representative: lead.representative ? (lang === "vi" ? `Anh/Chị ${lead.representative}` : lead.representative) : fallback,
    representative_raw: lead.representative || "",
    tax_code: lead.tax_code || "",
    founded_date: formatDateVi(lead.founded_date),
    province: lead.province || "",
    industry: lead.industry || "",
  };
}

const P = 'style="font-family:Arial,Helvetica,sans-serif;text-align:justify;text-justify:inter-word;margin:0 0 16px;white-space:pre-line;"';
const LINK = 'style="font-family:Arial,Helvetica,sans-serif;color:#067a98;text-decoration:underline;"';

/** Biến địa chỉ web (https://…) và email trong nội dung thành link bấm được. Chạy sau escapeHtml. */
export function linkify(escaped: string) {
  return escaped.replace(
    /(https?:\/\/[^\s<]*[^\s<.,;:!?)])|([A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+)/g,
    (_m, url, email) => (url ? `<a href="${url}" ${LINK}>${url}</a>` : `<a href="mailto:${email}" ${LINK}>${email}</a>`),
  );
}

const paragraphs = (body: string) => body.split(/\n\s*\n/).map((p) => `<p align="justify" ${P}>${linkify(escapeHtml(p))}</p>`).join("");

function signature(email: string, signoff: string, website: string, phone: string) {
  const site = website.replace(/^https?:\/\//, "").replace(/\/$/, "");
  return `<p style="font-family:Arial,Helvetica,sans-serif;text-align:left;margin:20px 0 0;">${escapeHtml(signoff)}</p>
  <p style="font-family:Arial,Helvetica,sans-serif;text-align:left;margin:14px 0 0;font-weight:700;">FACS (VIETNAM) TEAM</p>
  <p style="font-family:Arial,Helvetica,sans-serif;text-align:left;margin:7px 0 0;">Email: <a href="mailto:${escapeHtml(email)}" style="font-family:Arial,Helvetica,sans-serif;color:#067a98;">${escapeHtml(email)}</a><br>Website: <a href="${escapeHtml(website)}" style="font-family:Arial,Helvetica,sans-serif;color:#067a98;">${escapeHtml(site)}</a><br>Hotline: ${escapeHtml(phone)}</p>`;
}

const SEPARATOR = '<div style="font-family:Arial,Helvetica,sans-serif;margin:30px 0;text-align:center;color:#a3acb9;letter-spacing:1px;">-------------------</div>';

/** Chân email: thông tin người quảng cáo (NĐ 91 Điều 19) + link từ chối nhận (Điều 20), song ngữ. */
function legalFooter(s: OutreachSettings, senderEmail: string, unsubUrl: string) {
  const link = `<a href="${escapeHtml(unsubUrl)}" style="font-family:Arial,Helvetica,sans-serif;color:#067a98;text-decoration:underline;">`;
  return `<div style="font-family:Arial,Helvetica,sans-serif;padding-top:18px;font-size:11px;line-height:1.6;color:#8a95a5;max-width:640px;">
    <strong>${escapeHtml(s.advertiser_name)}</strong><br>
    ${escapeHtml(s.advertiser_address)}<br>
    ĐT/Tel: ${escapeHtml(s.advertiser_phone)} · Email: ${escapeHtml(senderEmail)} · Website: ${escapeHtml(s.advertiser_website)}<br><br>
    Anh/Chị nhận email này vì thông tin doanh nghiệp được công bố khi đăng ký thành lập. Nếu không muốn nhận thêm email từ FACS, ${link}bấm vào đây để từ chối nhận</a> hoặc trả lời email với nội dung “Từ chối”.<br>
    You received this email because your company's details were published upon registration. To stop receiving emails from FACS, ${link}unsubscribe here</a> or reply “Unsubscribe”.
  </div>`;
}

function shell(content: string, footer: string, siteUrl: string) {
  const baseUrl = siteUrl.replace(/\/$/, "");
  return `<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#eef1f4;color:#243044;font-family:Arial,Helvetica,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="font-family:Arial,Helvetica,sans-serif;background:#eef1f4;">
    <tr><td align="center" style="font-family:Arial,Helvetica,sans-serif;padding:34px 14px 44px;">
      <img src="${baseUrl}/facs-email-signature-banner.png" alt="FACS" width="190" style="font-family:Arial,Helvetica,sans-serif;display:block;width:190px;max-width:48%;height:auto;margin:0 auto 22px;border:0;">
      <table role="presentation" width="640" cellspacing="0" cellpadding="0" border="0" style="font-family:Arial,Helvetica,sans-serif;width:100%;max-width:640px;background:#ffffff;border:1px solid #d8dee6;border-top:4px solid #22d3ee;">
        <tr><td align="justify" style="padding:34px 38px;color:#243044;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.72;text-align:justify;text-justify:inter-word;">${content}</td></tr>
      </table>
      ${footer}
    </td></tr>
  </table>
</body></html>`;
}

export function buildOutreachEmail(
  lead: OutreachLead,
  template: OutreachTemplate,
  settings: OutreachSettings,
  opts: { siteUrl: string; senderEmail: string; unsubscribeUrl: string },
) {
  const subject = ensureAdLabel(fill(template.subject, variables(lead, "vi")).replace(/\s+/g, " ").trim()).slice(0, 300);
  const vi = paragraphs(fill(template.body_vi, variables(lead, "vi"))) + signature(opts.senderEmail, "Trân trọng,", settings.advertiser_website, settings.advertiser_phone);
  const en = template.body_en.trim()
    ? SEPARATOR + paragraphs(fill(template.body_en, variables(lead, "en"))) + signature(opts.senderEmail, "Best regards,", settings.advertiser_website, settings.advertiser_phone)
    : "";
  const html = shell(vi + en, legalFooter(settings, opts.senderEmail, opts.unsubscribeUrl), opts.siteUrl);
  return { subject, html };
}

/** NĐ 91 Điều 20 khoản 3: gửi ngay xác nhận đã nhận yêu cầu từ chối. */
export function buildUnsubscribeConfirmEmail(companyName: string, settings: OutreachSettings, opts: { siteUrl: string; senderEmail: string }) {
  const subject = "[FACS] Xác nhận từ chối nhận email | Unsubscribe confirmation";
  const body = paragraphs(
    `FACS đã nhận được yêu cầu từ chối nhận email của ${companyName}. Từ thời điểm này, FACS sẽ không gửi thêm email giới thiệu dịch vụ tới địa chỉ này.\n\nNếu yêu cầu này không phải do Anh/Chị thực hiện, vui lòng phản hồi email này.`,
  ) + SEPARATOR + paragraphs(
    `FACS has received the unsubscribe request for ${companyName}. We will not send any further promotional emails to this address.\n\nIf you did not make this request, please reply to this email.`,
  ) + signature(opts.senderEmail, "Trân trọng / Best regards,", settings.advertiser_website, settings.advertiser_phone);
  const footer = `<div style="font-family:Arial,Helvetica,sans-serif;padding-top:18px;font-size:11px;line-height:1.6;color:#8a95a5;">${escapeHtml(settings.advertiser_name)} · ${escapeHtml(settings.advertiser_address)}</div>`;
  return { subject, html: shell(body, footer, opts.siteUrl) };
}

export const SAMPLE_LEAD: OutreachLead = {
  company_name: "CÔNG TY TNHH THƯƠNG MẠI ABC",
  tax_code: "0319999999",
  founded_date: "2026-11-28",
  representative: "Nguyễn Văn A",
  email: "info@abc-trading.vn",
  email_kind: "business",
  province: "TP. Hồ Chí Minh",
  industry: "Bán buôn máy móc, thiết bị",
};
