// Bản đang viết dở của bài Insights, tự lưu trong trình duyệt để đóng nhầm tab không mất.
// Không ghi lên máy chủ: bài đang công khai chỉ đổi khi bấm Lưu nháp / Hẹn giờ / Đăng ngay.
const PREFIX = "facs-post-draft:";

// Phần người viết sửa được. Trạng thái đăng và ngày đăng không nằm trong bản nháp tạm hay bản khôi phục.
export const EDITABLE_FIELDS = [
  "slug_vi", "slug_en", "category", "title_vi", "title_en", "excerpt_vi", "excerpt_en", "content_vi", "content_en",
  "cover_image_url", "cover_image_alt_vi", "cover_image_alt_en", "author_name_vi", "author_name_en", "featured", "homepage_hero",
  "seo_title_vi", "seo_title_en", "seo_description_vi", "seo_description_en", "email_delivery_mode",
];

/** Lấy phần sửa được; ô trống và null coi như nhau để không báo "có thay đổi" nhầm. */
export function pickEditable(post) {
  return Object.fromEntries(EDITABLE_FIELDS.filter((field) => post[field] !== undefined).map((field) => [field, post[field] ?? ""]));
}

const keyOf = (id) => `${PREFIX}${id || "new"}`;

export function readDraft(id) {
  try {
    const draft = JSON.parse(localStorage.getItem(keyOf(id)));
    return draft?.fields && draft.savedAt ? draft : null;
  } catch {
    return null;
  }
}

/** Trả về giờ lưu, hoặc null nếu trình duyệt chặn / hết chỗ lưu. */
export function writeDraft(id, fields, baseUpdatedAt) {
  try {
    const savedAt = new Date().toISOString();
    localStorage.setItem(keyOf(id), JSON.stringify({ fields, savedAt, baseUpdatedAt: baseUpdatedAt || null }));
    return savedAt;
  } catch {
    return null;
  }
}

export function clearDraft(id) {
  try {
    localStorage.removeItem(keyOf(id));
  } catch {
    // Bỏ qua.
  }
}
