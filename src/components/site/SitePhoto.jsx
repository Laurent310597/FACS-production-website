import { useState } from "react";

const WIDTHS = [480, 768, 1080, 1440, 1920];
const unsplash = (id, w) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=72`;

/**
 * Ảnh minh hoạ tối ưu: nhiều kích thước (srcset), tải lười, khung có lớp màu thương hiệu.
 * - `photo.src` + `photo.widths`: ảnh nội bộ trong /public (đã chỉnh màu), xuất `${src}-${w}.webp` và `${src}-1080.jpg` dự phòng.
 * - `photo.id`: ảnh Unsplash (CDN tự chọn WebP/AVIF).
 * Ảnh lỗi / không tải được → giữ nền gradient thay vì biểu tượng ảnh hỏng.
 */
export default function SitePhoto({ photo, alt, className = "", sizes = "(min-width: 1024px) 50vw, 100vw", priority = false }) {
  const [failed, setFailed] = useState(false);
  const imgProps = {
    sizes,
    alt,
    loading: priority ? "eager" : "lazy",
    fetchPriority: priority ? "high" : "auto",
    decoding: "async",
    onError: () => setFailed(true),
  };

  let media = null;
  if (!failed && photo?.src) {
    media = (
      <picture>
        <source type="image/webp" srcSet={photo.widths.map((w) => `${photo.src}-${w}.webp ${w}w`).join(", ")} sizes={sizes} />
        <img src={`${photo.src}-1080.jpg`} {...imgProps} />
      </picture>
    );
  } else if (!failed && photo?.id) {
    media = <img src={unsplash(photo.id, 1080)} srcSet={WIDTHS.map((w) => `${unsplash(photo.id, w)} ${w}w`).join(", ")} {...imgProps} />;
  }

  return <div className={`site-photo ${className}`}>{media}</div>;
}
