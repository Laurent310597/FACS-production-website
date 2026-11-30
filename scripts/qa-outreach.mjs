// Kiểm thử logic thuần của CMS > Sales > Tiếp cận DN mới:  npm run qa:outreach
import assert from "node:assert/strict";
import test from "node:test";
import {
  DEFAULT_OUTREACH_SETTINGS,
  DEFAULT_OUTREACH_TEMPLATE,
  SAMPLE_LEAD,
  advertiserMissing,
  buildOutreachEmail,
  buildUnsubscribeConfirmEmail,
  cleanLead,
  cleanSettings,
  cleanTemplate,
  emailKind,
  linkify,
  ensureAdLabel,
  maskEmail,
  parseDate,
  unsubscribeToken,
  unsubscribeUrl,
  verifyUnsubscribeToken,
  variables,
} from "../supabase/functions/_shared/outreach.ts";
import { normalizeLeadMatrix } from "../src/lib/outreachFile.js";

const ready = { ...DEFAULT_OUTREACH_SETTINGS, advertiser_address: "Tầng 5, 123 Lê Lợi, TP. Hồ Chí Minh" };
const LEAD_ID = "6f1c1e8a-3c55-4b1e-9d1f-2a9f3b7c8d11";

test("phân loại email doanh nghiệp / cá nhân", () => {
  assert.equal(emailKind("info@abc.vn"), "business");
  assert.equal(emailKind("Giamdoc@Gmail.com".toLowerCase()), "personal");
  assert.equal(emailKind("x@yahoo.com.vn"), "personal");
  assert.equal(emailKind(""), "none");
  assert.equal(emailKind("khong-phai-email"), "none");
});

test("đọc ngày thành lập nhiều định dạng", () => {
  assert.equal(parseDate("28/11/2026"), "2026-11-28");
  assert.equal(parseDate("2026-11-28"), "2026-11-28");
  assert.equal(parseDate("1-2-2026"), "2026-02-01");
  assert.equal(parseDate(46354), "2026-11-28"); // số ngày Excel
  assert.equal(parseDate(new Date(2026, 10, 28)), "2026-11-28");
  assert.equal(parseDate("31/02/2026"), null);
  assert.equal(parseDate("abc"), null);
  assert.equal(parseDate(""), null);
});

test("chuẩn hóa dòng doanh nghiệp", () => {
  const mixed = cleanLead({ company_name: "X", email: "sai; Info@ABC.vn" });
  assert.equal(mixed.ok, true, "ô có cả địa chỉ sai lẫn đúng: lấy địa chỉ hợp lệ đầu tiên");
  assert.equal(mixed.lead.email, "info@abc.vn");
  assert.equal(cleanLead({ company_name: "X", email: "khong-phai-email" }).ok, false);
  const ok2 = cleanLead({ company_name: "  CÔNG TY  ABC ", tax_code: "0312345678", email: "Info@ABC.vn; b@c.vn", founded_date: "28/11/2026" });
  assert.equal(ok2.ok, true);
  assert.equal(ok2.lead.company_name, "CÔNG TY ABC");
  assert.equal(ok2.lead.email, "info@abc.vn");
  assert.equal(ok2.lead.email_kind, "business");
  assert.equal(ok2.lead.founded_date, "2026-11-28");
  assert.equal(cleanLead({ company_name: "" }).ok, false);
  assert.equal(cleanLead({ company_name: "A", founded_date: "hôm qua" }).ok, false);
  const noEmail = cleanLead({ company_name: "A" });
  assert.equal(noEmail.ok, true);
  assert.equal(noEmail.lead.email, null);
  assert.equal(noEmail.lead.email_kind, "none");
});

test("nhãn [QC] luôn ở đầu tiêu đề (NĐ 91 Điều 18)", () => {
  assert.equal(ensureAdLabel("Chúc mừng thành lập"), "[QC] Chúc mừng thành lập");
  assert.equal(ensureAdLabel("[qc] Chúc mừng"), "[QC] Chúc mừng");
  assert.equal(ensureAdLabel("[AD] Hello"), "[AD] Hello");
  assert.equal(cleanTemplate({ name: "x", subject: "Xin chào", body_vi: "a" }).template.subject, "[QC] Xin chào");
  assert.equal(cleanTemplate({ name: "", subject: "x", body_vi: "a" }).ok, false);
  assert.equal(cleanTemplate({ name: "x", subject: "x", body_vi: "" }).ok, false);
});

test("thiếu thông tin người quảng cáo thì chặn gửi (NĐ 91 Điều 19)", () => {
  assert.match(advertiserMissing(DEFAULT_OUTREACH_SETTINGS), /địa chỉ/);
  assert.equal(advertiserMissing(ready), null);
  assert.equal(cleanSettings({ ...ready, daily_limit: 0 }).ok, false);
  assert.equal(cleanSettings({ ...ready, daily_limit: 501 }).ok, false);
  assert.equal(cleanSettings({ ...ready, daily_limit: 12.5 }).ok, false);
  const s2 = cleanSettings({ ...ready, daily_limit: 60, allow_personal_emails: "true" });
  assert.equal(s2.ok, true);
  assert.equal(s2.settings.allow_personal_emails, false, "chỉ true thật mới bật email cá nhân");
});

test("token hủy nhận: đúng doanh nghiệp, sai là từ chối", async () => {
  const token = await unsubscribeToken(LEAD_ID, "secret-1");
  assert.equal(token.length, 32);
  assert.equal(await verifyUnsubscribeToken(LEAD_ID, token, "secret-1"), true);
  assert.equal(await verifyUnsubscribeToken(LEAD_ID, token, "secret-2"), false);
  assert.equal(await verifyUnsubscribeToken("6f1c1e8a-3c55-4b1e-9d1f-2a9f3b7c8d12", token, "secret-1"), false);
  assert.equal(await verifyUnsubscribeToken("not-a-uuid", token, "secret-1"), false);
  assert.match(unsubscribeUrl("https://facs.vn/", LEAD_ID, token), /^https:\/\/facs\.vn\/unsubscribe\?l=6f1c.*&t=/);
});

test("che email trên trang hủy nhận", () => {
  assert.equal(maskEmail("nguyenvana@gmail.com"), "ng•••••••a@gmail.com");
  assert.equal(maskEmail("ab@x.vn"), "ab•••@x.vn");
});

test("biến mẫu: thiếu người đại diện thì xưng Ban Giám đốc", () => {
  assert.equal(variables(SAMPLE_LEAD, "vi").representative, "Anh/Chị Nguyễn Văn A");
  assert.equal(variables({ company_name: "X" }, "vi").representative, "Ban Giám đốc");
  assert.equal(variables({ company_name: "X" }, "en").representative, "Sir/Madam");
  assert.equal(variables(SAMPLE_LEAD, "vi").founded_date, "28/11/2026");
});

test("dựng email: nhãn, thông tin FACS, link hủy, chống chèn HTML", async () => {
  const url = unsubscribeUrl("https://facs.vn", LEAD_ID, await unsubscribeToken(LEAD_ID, "k"));
  const lead = { ...SAMPLE_LEAD, company_name: "ABC <script>alert(1)</script>" };
  const mail = buildOutreachEmail(lead, DEFAULT_OUTREACH_TEMPLATE, ready, { siteUrl: "https://facs.vn", senderEmail: "contact@facs.vn", unsubscribeUrl: url });
  assert.ok(mail.subject.startsWith("[QC] Chúc mừng ABC"));
  assert.ok(!mail.html.includes("<script>"));
  assert.ok(mail.html.includes("&lt;script&gt;"));
  assert.ok(mail.html.includes(url.replaceAll("&", "&amp;")));
  assert.ok(mail.html.includes("Tầng 5, 123 Lê Lợi"));
  assert.ok(mail.html.includes("CÔNG TY TNHH FACS (VIỆT NAM)"));
  assert.ok(mail.html.includes("Anh/Chị Nguyễn Văn A"));
  assert.ok(mail.html.includes("Dear Nguyễn Văn A"));
  const viOnly = buildOutreachEmail(SAMPLE_LEAD, { ...DEFAULT_OUTREACH_TEMPLATE, body_en: "" }, ready, { siteUrl: "https://facs.vn", senderEmail: "contact@facs.vn", unsubscribeUrl: url });
  assert.ok(!viOnly.html.includes("Best regards"));
  const confirm = buildUnsubscribeConfirmEmail("ABC", ready, { siteUrl: "https://facs.vn", senderEmail: "contact@facs.vn" });
  assert.ok(confirm.html.includes("không gửi thêm"));
});

test("đọc file của nhà cung cấp: tự nhận tên cột, đánh dấu lỗi", () => {
  const matrix = [
    ["DANH SÁCH DOANH NGHIỆP MỚI THÀNH LẬP"],
    [],
    ["STT", "Mã số DN", "Tên công ty", "Ngày cấp", "Người đại diện pháp luật", "Thư điện tử", "Tỉnh/TP", "Ngành nghề kinh doanh chính"],
    [1, "0319999991", "CTY A", new Date(2026, 10, 28), "Nguyễn A", "a@a.vn", "HCM", "Bán buôn"],
    [2, "0319999992", "CTY B", "29/11/2026", "Trần B", "giamdoc@gmail.com", "HN", ""],
    [3, "", "", "", "", "sai-email", "", ""],
    [],
  ];
  const { rows, errors, unknownHeaders } = normalizeLeadMatrix(matrix);
  assert.deepEqual(errors, []);
  assert.deepEqual(unknownHeaders, ["STT"]);
  assert.equal(rows.length, 3);
  assert.equal(rows[0].company_name, "CTY A");
  assert.equal(rows[0].founded_date, "2026-11-28");
  assert.equal(rows[0]._kind, "business");
  assert.equal(rows[1]._kind, "personal");
  assert.ok(rows[2]._errors.length >= 2);
  assert.equal(normalizeLeadMatrix([["a", "b"], ["1", "2"]]).rows.length, 0);
});

test("mẫu mặc định: tiếng Anh dịch đủ, cùng cấu trúc tiếng Việt", () => {
  const { body_vi: vi, body_en: en } = DEFAULT_OUTREACH_TEMPLATE;
  const shape = (t) => ({
    paragraphs: t.split(/\n\s*\n/).length,
    numbered: (t.match(/^\d+\. /gm) || []).length,
    bullets: (t.match(/^• /gm) || []).length,
    urls: t.match(/https:\/\/\S+?(?=[\s,]|$)/g),
    emails: t.match(/[\w.+-]+@[\w-]+\.[\w.]+\w/g),
    hotline: t.includes("(+84) 972 798 424"),
    vars: (t.match(/\{\{\w+\}\}/g) || []).sort(),
  });
  assert.deepEqual(shape(en), shape(vi));
  assert.equal(shape(vi).numbered, 4);
  assert.equal(shape(vi).paragraphs, 6);
  assert.ok(vi.includes("Hồ sơ khai thuế ban đầu") && en.includes("Initial tax filings"));
  assert.ok(vi.includes("bộ máy kế toán") && en.includes("Accounting function"));
  assert.ok(vi.includes("FACS là đơn vị tư vấn") && en.includes("FACS is a financial, legal"));
  assert.ok(vi.length < 1500, `bản tiếng Việt nên gọn (hiện ${vi.length} ký tự)`);
});

test("link web và email trong nội dung bấm được", () => {
  assert.equal(
    linkify("Xem https://facs.vn/services hoặc email contact@facs.vn."),
    'Xem <a href="https://facs.vn/services" style="font-family:Arial,Helvetica,sans-serif;color:#067a98;text-decoration:underline;">https://facs.vn/services</a> hoặc email <a href="mailto:contact@facs.vn" style="font-family:Arial,Helvetica,sans-serif;color:#067a98;text-decoration:underline;">contact@facs.vn</a>.',
  );
  assert.ok(!linkify("không có link").includes("<a"));
});
