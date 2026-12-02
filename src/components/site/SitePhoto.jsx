import { useState } from "react";

const WIDTHS = [480, 768, 1080, 1440, 1920];
// `ratio` (cao/rộng) + `crop`: để Unsplash tự cắt ảnh theo đúng khung hiển thị (vd. khung dọc đầu trang).
const unsplash = (id, w, { ratio, crop } = {}) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}${ratio ? `&h=${Math.round(w * ratio)}` : ""}${crop ? `&crop=${crop}` : ""}&q=72`;

/**
 * Ảnh minh hoạ tối ưu: nhiều kích thước (srcset), tải lười, khung có lớp màu thương hiệu.
 * - `photo.src` + `photo.widths`: ảnh nội bộ trong /public (đã chỉnh màu), xuất `${src}-${w}.webp` và `${src}-1080.jpg` dự phòng.
 * - `photo.id`: ảnh Unsplash (CDN tự chọn WebP/AVIF); `photo.tone`: chỉnh màu theo tông thương hiệu ngay trên trình duyệt.
 * - `photo.fallback`: ảnh nội bộ dùng thay khi ảnh chính không tải được.
 * Không có ảnh dự phòng → giữ nền gradient thay vì biểu tượng ảnh hỏng.
 */
export default function SitePhoto({ photo, alt, className = "", sizes = "(min-width: 1024px) 50vw, 100vw", priority = false }) {
  const [failed, setFailed] = useState(false);
  const imgProps = {
    sizes,
    alt,
    loading: priority ? "eager" : "lazy",
    fetchPriority: priority ? "high" : "auto",
    decoding: "async",
  };
  const source = failed ? photo?.fallback : photo;
  const tone = !failed && photo?.tone;

  let media = null;
  if (source?.src) {
    media = (
      <picture>
        <source type="image/webp" srcSet={source.widths.map((w) => `${source.src}-${w}.webp ${w}w`).join(", ")} sizes={sizes} />
        <img src={`${source.src}-1080.jpg`} {...imgProps} onError={() => setFailed(true)} />
      </picture>
    );
  } else if (source?.id) {
    const opts = { ratio: source.ratio, crop: source.crop };
    media = (
      <img
        src={unsplash(source.id, 1080, opts)}
        srcSet={WIDTHS.map((w) => `${unsplash(source.id, w, opts)} ${w}w`).join(", ")}
        {...imgProps}
        onError={() => setFailed(true)}
      />
    );
  }

  return <div className={`site-photo ${tone ? "site-photo--tone" : ""} ${className}`}>{media}</div>;
}
