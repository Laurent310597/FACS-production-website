// Mẫu lời dẫn của hai email gửi từ CMS cho khách hàng: Insights và Legal Calendar.
// Phần tự động (tiêu đề/tóm tắt bài viết, bảng mốc pháp lý, nút, chữ ký) vẫn do hệ thống dựng;
// admin chỉ sửa tiêu đề email và lời dẫn hai ngôn ngữ trong CMS > Automation > Mẫu email.
// Tệp thuần, không phụ thuộc Deno: CMS cũng dùng để xem trước đúng như email thật.

export type ContentTemplateKey = "insight_article" | "legal_monthly";

export type ContentTemplate = {
  template_key: ContentTemplateKey;
  subject: string;
  body_vi: string;
  body_en: string;
};

export const DEFAULT_CONTENT_TEMPLATES: Record<ContentTemplateKey, ContentTemplate> = {
  insight_article: {
    template_key: "insight_article",
    subject: "[FACS Insight] - {{title_vi}} | {{title_en}}",
    body_vi: "Kính gửi Quý Khách hàng,\n\nFACS trân trọng giới thiệu bài viết mới trên chuyên mục Insights:",
    body_en: "Dear Valued Clients,\n\nWe are pleased to share a new article from FACS Insights:",
  },
  legal_monthly: {
    template_key: "legal_monthly",
    subject: "[FACS Legal Calendar] - Các mốc thời hạn pháp lý {{month_vi}} | Compliance deadlines for {{month_en}}",
    body_vi: "Kính gửi Quý Khách hàng,\n\nFACS trân trọng gửi đến Quý Khách hàng **{{deadlines_vi}}** cần lưu ý trong **{{month_vi}}** (chi tiết song ngữ bên dưới). Quý Khách hàng vui lòng rà soát các nghĩa vụ áp dụng cho doanh nghiệp mình để chủ động chuẩn bị và thực hiện đúng hạn.",
    body_en: "Dear Valued Clients,\n\nFACS is pleased to share **{{deadlines_en}}** to note in **{{month_en}}** (bilingual details below). Please review the obligations that apply to your company so that they can be prepared and completed on time.",
  },
};

/** Biến được phép dùng trong từng mẫu. */
export const CONTENT_TEMPLATE_VARIABLES: Record<ContentTemplateKey, string[]> = {
  insight_article: ["title_vi", "title_en", "date_vi", "date_en"],
  legal_monthly: ["month_vi", "month_en", "deadlines_vi", "deadlines_en"],
};

export function isContentTemplateKey(value: unknown): value is ContentTemplateKey {
  return typeof value === "string" && Object.hasOwn(DEFAULT_CONTENT_TEMPLATES, value);
}

/** Tên biến không hợp lệ trong nội dung (để báo lỗi trước khi lưu, tránh khách nhận chữ {{...}}). */
export function unknownVariables(key: ContentTemplateKey, ...values: string[]) {
  const allowed = new Set(CONTENT_TEMPLATE_VARIABLES[key]);
  const found = values.flatMap((value) => Array.from(value.matchAll(/\{\{([^{}]*)\}\}/g), (match) => match[1]));
  return Array.from(new Set(found.filter((name) => !allowed.has(name))));
}

const PARAGRAPH = "font-family:Arial,Helvetica,sans-serif;text-align:justify;text-justify:inter-word;margin:0 0 16px;";

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function fill(value: string, variables: Record<string, string>) {
  return value.replace(/\{\{([a-z_]+)\}\}/g, (match, name) => (Object.hasOwn(variables, name) ? variables[name] : match));
}

export function renderSubject(value: string, variables: Record<string, string>) {
  return fill(value, variables).replace(/\s*[\r\n]+\s*/g, " ");
}

/** Lời dẫn → các đoạn HTML: dòng trống tách đoạn, **chữ** thành in đậm, mọi ký tự khác được escape. */
export function renderIntroHtml(value: string, variables: Record<string, string>, lastExtra = "") {
  const safe = Object.fromEntries(Object.entries(variables).map(([name, content]) => [name, escapeHtml(content)]));
  const paragraphs = value.replaceAll("\r\n", "\n").trim().split(/\n\s*\n/);
  return paragraphs.map((paragraph, index) => {
    const html = fill(escapeHtml(paragraph).replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>").replaceAll("\n", "<br>"), safe);
    return `<p align="justify" style="${PARAGRAPH}${index === paragraphs.length - 1 ? lastExtra : ""}">${html}</p>`;
  }).join("\n    ");
}

export function renderIntroText(value: string, variables: Record<string, string>) {
  return fill(value.replaceAll("\r\n", "\n").trim().replace(/\*\*([^*\n]+)\*\*/g, "$1"), variables);
}

/**
 * Phần thêm vào mã băm nội dung: rỗng khi dùng mẫu mặc định, nên các email đã xem trước / hẹn giờ
 * bằng mẫu mặc định không bị mất xác nhận. Đổi mẫu thì phải xem trước và gửi thử lại.
 */
export function templateHashPart(template?: ContentTemplate | null) {
  return template ? { custom_template: [template.subject, template.body_vi, template.body_en] } : {};
}

type TemplateReader = {
  // deno-lint-ignore no-explicit-any
  from: (table: string) => any;
};

/** Mẫu admin đã lưu, hoặc null nếu dùng mặc định. Lỗi đọc thì dừng gửi thay vì âm thầm dùng sai mẫu. */
export async function loadContentTemplate(admin: TemplateReader, key: ContentTemplateKey): Promise<ContentTemplate | null> {
  const { data, error } = await admin.from("form_email_templates")
    .select("template_key,subject,body_vi,body_en").eq("template_key", key).maybeSingle();
  if (error) {
    if (error.code === "42P01") return null; // môi trường chưa có bảng mẫu
    throw new Error(`Không thể đọc mẫu email: ${error.message}`);
  }
  return data || null;
}
