import { useEffect, useRef, useState } from "react";

const WIDTHS = [480, 768, 1080, 1440, 1920];
// `ratio` (cao/rộng) + `crop`: để Unsplash tự cắt ảnh theo đúng khung hiển thị.
const unsplash = (id, w, { ratio, crop } = {}) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}${ratio ? `&h=${Math.round(w * ratio)}` : ""}${crop ? `&crop=${crop}` : ""}&q=72`;

/**
 * Ảnh trên "tấm kính": ảnh được chỉnh màu theo tông thương hiệu, phủ lớp kính có viền sáng.
 * Rê chuột: tấm kính nghiêng nhẹ theo con trỏ, ảnh trượt ngược chiều (chiều sâu), vệt phản chiếu
 * và viền sáng chạy theo con trỏ, màu ảnh "mở" dần về tự nhiên. Không áp dụng cho cảm ứng và khi
 * người dùng bật giảm chuyển động.
 *
 * - `photo.src` + `photo.widths`: ảnh nội bộ (đã chỉnh màu sẵn).
 * - `photo.id`: ảnh Unsplash, chỉnh màu bằng CSS (`site-photo--tone`).
 * - `photo.fallback`: ảnh nội bộ dùng thay khi ảnh chính không tải được.
 * - `tilt`: bật nghiêng 3D (tắt cho ảnh nằm trong thẻ).  `frost`: viền kính mờ (ảnh lớn đầu trang).
 */
export default function SitePhoto({ photo, alt, className = "", sizes = "(min-width: 1024px) 50vw, 100vw", priority = false, tilt = true, frost = false }) {
  const ref = useRef(null);
  const frame = useRef(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const setPointer = (x, y) => {
    const el = ref.current;
    if (!el) return;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      el.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
      el.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
      el.style.setProperty("--tx", (x - 0.5).toFixed(3));
      el.style.setProperty("--ty", (y - 0.5).toFixed(3));
    });
  };
  const onPointerMove = (event) => {
    if (event.pointerType !== "mouse") return;
    const rect = ref.current.getBoundingClientRect();
    setPointer((event.clientX - rect.left) / rect.width, (event.clientY - rect.top) / rect.height);
  };
  const onPointerLeave = () => setPointer(0.5, 0.5);

  const imgProps = {
    sizes,
    alt,
    loading: priority ? "eager" : "lazy",
    fetchPriority: priority ? "high" : "auto",
    decoding: "async",
    onError: () => setFailed(true),
  };
  const source = failed ? photo?.fallback : photo;
  const tone = Boolean(source?.id);

  let media = null;
  if (source?.src) {
    media = (
      <picture>
        <source type="image/webp" srcSet={source.widths.map((w) => `${source.src}-${w}.webp ${w}w`).join(", ")} sizes={sizes} />
        <img src={`${source.src}-1080.jpg`} {...imgProps} />
      </picture>
    );
  } else if (source?.id) {
    const opts = { ratio: source.ratio, crop: source.crop };
    media = <img src={unsplash(source.id, 1080, opts)} srcSet={WIDTHS.map((w) => `${unsplash(source.id, w, opts)} ${w}w`).join(", ")} {...imgProps} />;
  }

  const classes = ["site-photo", tone && "site-photo--tone", tilt && "site-photo--tilt", frost && "site-photo--frost", className].filter(Boolean).join(" ");

  return (
    <div
      ref={ref}
      className={classes}
      style={source?.position ? { "--pos": source.position } : undefined}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
    >
      <div className="site-photo__stage">{media}</div>
      <span className="site-photo__sheen" aria-hidden="true" />
      {frost && <span className="site-photo__frost" aria-hidden="true" />}
      <span className="site-photo__rim" aria-hidden="true" />
    </div>
  );
}
