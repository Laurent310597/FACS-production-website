import { slugify } from "./insights";
import { supabase } from "./supabaseClient";

const BUCKET = "insight-images";
const MAX_BYTES = 5 * 1024 * 1024;
const MAX_WIDTH = 1600;
const TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

/** Thu ảnh về tối đa 1600 px và nén WebP để bài tải nhanh. Ảnh GIF giữ nguyên vì có thể là ảnh động. */
async function shrink(file) {
  if (file.type === "image/gif") return file;
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, MAX_WIDTH / bitmap.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/webp", 0.85));
  // Trình duyệt không hỗ trợ WebP trả về PNG; ảnh vốn đã nhẹ hơn thì giữ ảnh gốc.
  return blob?.type === "image/webp" && (scale < 1 || blob.size < file.size) ? blob : file;
}

/** Tải một ảnh trong bài viết lên kho ảnh Insights, trả về đường dẫn công khai. */
export async function uploadArticleImage(file) {
  if (!TYPES.has(file.type)) throw new Error("Chỉ nhận ảnh JPG, PNG, WEBP hoặc GIF.");
  let image;
  try {
    image = await shrink(file);
  } catch {
    throw new Error("Không đọc được ảnh này. Vui lòng chọn ảnh khác.");
  }
  if (image.size > MAX_BYTES) throw new Error("Ảnh không được vượt quá 5 MB.");
  const name = slugify(file.name.replace(/\.[^.]+$/, "")) || "anh";
  const path = `articles/${Date.now()}-${name}.${image.type.split("/")[1].replace("jpeg", "jpg")}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, image, { cacheControl: "31536000", upsert: false, contentType: image.type });
  if (error) throw new Error(`Không thể tải ảnh: ${error.message}`);
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}
