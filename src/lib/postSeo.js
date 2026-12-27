// SEO của bài viết Insights: phần hiển thị trên Google / khi chia sẻ link và danh sách mục còn thiếu.
// Thuần JS: dùng chung cho trình soạn bài trong CMS và api/share.js (trả thẻ chia sẻ cho Facebook, LinkedIn…).

export const SITE_URL = "https://facs.vn";

const clean = (value) => String(value || "").trim();
export const plainText = (html) => clean(html).replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();

export function clip(value, max) {
  const text = clean(value).replace(/\s+/g, " ");
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ")) || cut}…`;
}

/** Nội dung Google và mạng xã hội thấy, theo đúng thứ tự ưu tiên của website. */
export function shareFields(post, language) {
  const other = language === "vi" ? "en" : "vi";
  const pick = (name) => clean(post[`${name}_${language}`]) || clean(post[`${name}_${other}`]);
  return {
    title: clean(post[`seo_title_${language}`]) || pick("title"),
    description: clean(post[`seo_description_${language}`]) || pick("excerpt"),
    slug: pick("slug") || clean(post.slug),
    image: clean(post.cover_image_url),
    imageAlt: pick("cover_image_alt") || pick("title"),
  };
}

const TITLE_MAX = 60;
const DESCRIPTION_MIN = 70;
const DESCRIPTION_MAX = 160;

/** Các mục cần có của một ngôn ngữ: [{ id, ok, label, hint }]. */
export function seoChecks(post, language) {
  const { title, description } = shareFields(post, language);
  const field = (name) => clean(post[`${name}_${language}`]);
  const content = field("content");
  const images = content.match(/<img\b[^>]*>/gi) || [];
  const missingAlt = images.filter((tag) => !/\balt\s*=\s*("[^"]*[^"\s][^"]*"|'[^']*[^'\s][^']*')/i.test(tag)).length;
  const checks = [
    { id: "title", ok: Boolean(field("title")) && title.length <= TITLE_MAX, label: "Tiêu đề trên Google", hint: field("title") ? `Đang dài ${title.length} ký tự, Google thường cắt sau khoảng ${TITLE_MAX}. Có thể đặt SEO title ngắn hơn.` : "Chưa có tiêu đề cho ngôn ngữ này." },
    { id: "description", ok: Boolean(field("seo_description")), label: "Mô tả SEO riêng", hint: "Chưa có Meta description, đang dùng tạm mô tả ngắn." },
    { id: "length", ok: description.length >= DESCRIPTION_MIN && description.length <= DESCRIPTION_MAX, label: `Mô tả dài ${DESCRIPTION_MIN}–${DESCRIPTION_MAX} ký tự`, hint: `Đang dài ${description.length} ký tự.` },
    { id: "cover", ok: Boolean(clean(post.cover_image_url)), label: "Ảnh bìa", hint: "Chưa có ảnh, link chia sẻ sẽ không có hình." },
    { id: "alt", ok: Boolean(field("cover_image_alt")), label: "Mô tả ảnh bìa", hint: "Giúp Google hiểu ảnh và hỗ trợ người khiếm thị." },
    { id: "headings", ok: /<h[23]\b/i.test(content), label: "Tiêu đề phụ trong bài", hint: "Chia bài bằng tiêu đề phụ để dễ đọc và dễ tìm." },
  ];
  if (images.length) checks.push({ id: "images", ok: missingAlt === 0, label: "Mô tả ảnh trong bài", hint: `${missingAlt} ảnh trong bài chưa có mô tả.` });
  return checks;
}
