import { useState } from "react";

const WIDTHS = [480, 768, 1080, 1440, 1920];
const url = (id, w) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=72`;

/**
 * Ảnh minh hoạ tối ưu: nhiều kích thước (srcset, WebP/AVIF tự động), tải lười, khung có lớp màu thương hiệu.
 * Ảnh lỗi / không tải được → giữ nền gradient thay vì biểu tượng ảnh hỏng.
 */
export default function SitePhoto({ photo, alt, className = "", sizes = "(min-width: 1024px) 50vw, 100vw", priority = false }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className={`site-photo ${className}`}>
      {photo?.id && !failed && (
        <img
          src={url(photo.id, 1080)}
          srcSet={WIDTHS.map((w) => `${url(photo.id, w)} ${w}w`).join(", ")}
          sizes={sizes}
          alt={alt}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
          decoding="async"
          onError={() => setFailed(true)}
        />
      )}
    </div>
  );
}
