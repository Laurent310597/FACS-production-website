// Danh mục mọi email gửi từ CMS. Bản xem trước dùng đúng hàm dựng email của máy chủ (tệp thuần trong
// supabase/functions/_shared), chỉ thay dữ liệu thật bằng dữ liệu minh hoạ.
import { CONTENT_TEMPLATE_VARIABLES, DEFAULT_CONTENT_TEMPLATES, unknownVariables } from "../../supabase/functions/_shared/cms-email-templates.ts";
import { buildInsightEmail } from "../../supabase/functions/_shared/email-template.ts";
import { buildCareerInternalEmail, buildContactInternalEmail, buildEditableReceipt, DEFAULT_RECEIPT_TEMPLATES } from "../../supabase/functions/_shared/form-email-templates.ts";
import { buildLegalCalendarEmail } from "../../supabase/functions/_shared/legal-calendar-email.ts";

const samplePerson = { id: "00000000-0000-4000-8000-000000000000", full_name: "Nguyễn Văn A", email: "nguyenvana@example.com", phone: "0900 000 000", submitted_at: "2026-12-01T02:00:00Z", internal_email_attempts: 0, receipt_email_attempts: 0 };
const sampleApplication = { ...samplePerson, position: "Tax Consultant", message: "Tôi mong muốn được trao đổi thêm về vị trí này.", cv_bucket: "", cv_path: "", cv_original_name: "CV.pdf", cv_mime_type: "application/pdf" };
const sampleInquiry = { ...samplePerson, company_name: "ABC Company", service_interest: "Tax Advisory", message: "Công ty chúng tôi cần tư vấn về quyết toán thuế năm." };
const samplePost = {
  id: samplePerson.id, slug: "bai-viet-minh-hoa", title_vi: "Tiêu đề bài viết minh hoạ", title_en: "Sample article title",
  excerpt_vi: "Đoạn tóm tắt của bài viết sẽ tự động hiển thị tại đây.", excerpt_en: "The article summary is inserted here automatically.", published_at: "2026-12-01T02:00:00Z",
};
const sampleEvents = [
  { id: "1", event_date: "2026-12-21", category: "tax", title_vi: "Mốc thuế minh hoạ", title_en: "Sample tax deadline" },
  { id: "2", event_date: "2026-12-31", category: "labor", title_vi: "Mốc lao động minh hoạ", title_en: "Sample labour deadline" },
];

const variableNotes = {
  full_name: "họ tên người gửi biểu mẫu", position: "vị trí ứng tuyển", company_name: "tên công ty", service_interest: "dịch vụ quan tâm",
  title_vi: "tiêu đề bài viết tiếng Việt", title_en: "tiêu đề bài viết tiếng Anh", date_vi: "ngày đăng kiểu Việt", date_en: "ngày đăng kiểu Anh",
  month_vi: "ví dụ: tháng 12/2026", month_en: "ví dụ: December 2026", deadlines_vi: "ví dụ: 5 mốc thời hạn pháp lý", deadlines_en: "ví dụ: 5 compliance deadlines",
};
const describe = (names) => names.map((name) => ({ name, note: variableNotes[name] }));

export const emailTemplateGroups = [
  {
    name: "Insights",
    templates: [{
      key: "insight_article", name: "Giới thiệu bài viết mới", sender: "infor@facs.vn", receiver: "Khách trong danh sách nhận email",
      description: "Gửi sau khi bài được đăng và admin xác nhận. Tiêu đề, tóm tắt và nút đọc bài lấy tự động từ bài viết.",
      defaults: DEFAULT_CONTENT_TEMPLATES.insight_article, variables: describe(CONTENT_TEMPLATE_VARIABLES.insight_article), rich: true,
      warning: "Đổi mẫu này thì các email Insights đang hẹn giờ phải xem trước, gửi thử và xác nhận lại.",
      testLink: { to: "/admin/email", label: "Gửi thử với bài thật" },
      build: (template, siteUrl) => buildInsightEmail(samplePost, siteUrl, false, template),
    }],
  },
  {
    name: "Legal Calendar",
    templates: [{
      key: "legal_monthly", name: "Lịch pháp lý hằng tháng", sender: "infor@facs.vn", receiver: "Khách trong danh sách nhận email",
      description: "Gửi khi admin chọn tháng và xác nhận. Bảng mốc pháp lý lấy tự động từ các mốc đã xuất bản và xác minh.",
      defaults: DEFAULT_CONTENT_TEMPLATES.legal_monthly, variables: describe(CONTENT_TEMPLATE_VARIABLES.legal_monthly), rich: true,
      warning: "Đổi mẫu này thì phải xem trước và gửi thử lại trước khi gửi lịch tháng cho khách hàng.",
      testLink: { to: "/admin/legal-email", label: "Gửi thử với tháng thật" },
      build: (template, siteUrl) => buildLegalCalendarEmail("2026-12", sampleEvents, siteUrl, false, template),
    }],
  },
  {
    name: "Careers",
    templates: [{
      key: "career_receipt", name: "Xác nhận ứng tuyển", sender: "hr@facs.vn", receiver: "Ứng viên",
      description: "Tự động gửi ngay sau khi ứng viên nộp hồ sơ trên website.",
      defaults: DEFAULT_RECEIPT_TEMPLATES.career_receipt, variables: describe(["full_name", "position"]), testable: true,
      build: (template, siteUrl) => buildEditableReceipt("career", sampleApplication, siteUrl, template),
    }, {
      key: "career_internal", name: "Báo có hồ sơ mới", sender: "hr@facs.vn", receiver: "Nội bộ FACS",
      description: "Tự động báo cho nội bộ. Nội dung lấy hoàn toàn từ hồ sơ nên chỉ xem, không chỉnh sửa.",
      build: (_, siteUrl) => buildCareerInternalEmail(sampleApplication, `${siteUrl}/admin/applications`),
    }],
  },
  {
    name: "Contact",
    templates: [{
      key: "contact_receipt", name: "Xác nhận liên hệ", sender: "contact@facs.vn", receiver: "Khách hàng",
      description: "Tự động gửi ngay sau khi khách gửi biểu mẫu liên hệ trên website.",
      defaults: DEFAULT_RECEIPT_TEMPLATES.contact_receipt, variables: describe(["full_name", "company_name", "service_interest"]), testable: true,
      build: (template, siteUrl) => buildEditableReceipt("contact", sampleInquiry, siteUrl, template),
    }, {
      key: "contact_internal", name: "Báo có yêu cầu mới", sender: "contact@facs.vn", receiver: "Nội bộ FACS",
      description: "Tự động báo cho nội bộ. Nội dung lấy hoàn toàn từ yêu cầu nên chỉ xem, không chỉnh sửa.",
      build: (_, siteUrl) => buildContactInternalEmail(sampleInquiry, `${siteUrl}/admin/inquiries`),
    }],
  },
];

export const emailTemplates = emailTemplateGroups.flatMap((group) => group.templates);

/** Tên biến gõ sai trong mẫu Insights/Legal; mẫu biểu mẫu không kiểm tra để giữ nguyên hành vi cũ. */
export function invalidVariables(entry, template) {
  return entry.rich ? unknownVariables(entry.key, template.subject, template.body_vi, template.body_en) : [];
}
