// Ảnh bìa bài viết lưu trên Supabase Storage thường là PNG 2MB+. Trên Vercel, ảnh được đưa qua
// dịch vụ tối ưu ảnh (/_vercel/image, cấu hình "images" trong vercel.json) để nhận bản WebP nhỏ
// đúng kích thước khung. Ở máy dev hoặc khi URL không thuộc Supabase Storage thì dùng ảnh gốc.
const SIZES = [384, 640, 1080];
const STORAGE_PATH = "/storage/v1/object/public/";

function canOptimize(url) {
  if (!url || typeof window === "undefined") return false;
  const host = window.location.hostname;
  if (host === "localhost" || host === "127.0.0.1") return false;
  try {
    const parsed = new URL(url);
    return parsed.hostname.endsWith(".supabase.co") && parsed.pathname.startsWith(STORAGE_PATH);
  } catch {
    return false;
  }
}

const optimized = (url, w, q = 75) => `/_vercel/image?url=${encodeURIComponent(url)}&w=${w}&q=${q}`;

// Trả về { src, srcSet } cho thẻ <img>; srcSet rỗng khi không tối ưu được.
export function coverImage(url, maxWidth = 640) {
  if (!canOptimize(url)) return { src: url, srcSet: undefined };
  const widths = SIZES.filter((w) => w <= maxWidth * 1.7);
  return {
    src: optimized(url, widths[Math.min(1, widths.length - 1)]),
    srcSet: widths.map((w) => `${optimized(url, w)} ${w}w`).join(", "),
  };
}
