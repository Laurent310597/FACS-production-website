// Từ chối nhận email Insights và lịch pháp lý.
// Hai email này gửi một thư chung (Bcc) cho cả danh sách nên link không thể gắn riêng từng khách:
// link mở trang facs.vn/unsubscribe, khách nhập email của mình để ngừng nhận.
// Tệp thuần, không phụ thuộc Deno: CMS cũng dùng để xem trước đúng như email thật.
import { buildEmailShell, buildEmailSignature } from "./form-email-templates.ts";

const P = "font-family:Arial,Helvetica,sans-serif;";

export function unsubscribePageUrl(siteUrl: string) {
  return `${siteUrl.trim().replace(/\/$/, "")}/unsubscribe`;
}

/** Dòng cuối của email gửi khách, song ngữ. */
export function unsubscribeNote(siteUrl: string) {
  const link = (label: string) => `<a href="${unsubscribePageUrl(siteUrl)}" target="_blank" rel="noopener noreferrer" style="${P}color:#067a98;text-decoration:underline;">${label}</a>`;
  return `<p style="${P}margin:24px 0 0;padding-top:14px;border-top:1px solid #e3e8ef;font-size:12px;line-height:1.6;color:#687386;text-align:left;">Quý Khách hàng nhận được email này vì có trong danh sách nhận thông tin của FACS. Nếu không muốn nhận nữa, vui lòng ${link("từ chối nhận email")}.<br><em>You receive this email because you are on the FACS mailing list. To stop receiving it, please ${link("unsubscribe")}.</em></p>`;
}

/** Email báo cho khách biết yêu cầu đã được ghi nhận. */
export function buildUnsubscribeConfirmation(siteUrl: string) {
  const text = (value: string) => `<p style="${P}margin:0 0 14px;text-align:left;">${value}</p>`;
  return {
    subject: "[FACS] Đã ngừng gửi email thông tin | You have been unsubscribed",
    html: buildEmailShell(`
      ${text("Kính gửi Quý Khách hàng,")}
      ${text("FACS đã ghi nhận yêu cầu và sẽ không gửi thêm email Insights và lịch pháp lý tới địa chỉ này.")}
      ${text("Nếu Quý Khách hàng không gửi yêu cầu này, vui lòng trả lời email để FACS đăng ký lại.")}
      <p style="${P}margin:18px 0 14px;text-align:left;color:#4b5565;"><em>We have recorded your request and will no longer send FACS Insights and legal calendar emails to this address. If you did not make this request, please reply to this email and we will restore your subscription.</em></p>
      ${buildEmailSignature("infor@facs.vn", "Trân trọng, | Sincerely,", "PHÒNG THÔNG TIN &amp; TRUYỀN THÔNG<br>INFORMATION &amp; COMMUNICATION DEPARTMENT")}
    `, siteUrl),
  };
}
