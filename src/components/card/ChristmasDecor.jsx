// Trang trí Giáng Sinh cho thẻ danh thiếp số: nón Noel, quả châu, nhành holly, dây châu, tuyết rơi, lời chúc.
// Hình vẽ SVG tự thiết kế, không dùng ảnh ngoài. Chỉ hiển thị trong mùa lễ (xem src/lib/season.js).
import { useId } from "react";
import { Snowflake } from "lucide-react";

const sid = (id) => id.replace(/[^a-zA-Z0-9_-]/g, "");

const BAUBLE = {
  red: ["#fca5a5", "#dc2626", "#7f1d1d"],
  green: ["#86efac", "#16a34a", "#14532d"],
  gold: ["#fef3c7", "#f59e0b", "#92400e"],
};

export function Bauble({ color = "red", className = "", style }) {
  const id = sid(useId());
  const [hi, mid, lo] = BAUBLE[color] || BAUBLE.red;
  return (
    <svg viewBox="0 0 30 40" className={className} style={style} aria-hidden="true">
      <defs>
        <radialGradient id={`b${id}`} cx="0.35" cy="0.32" r="0.75">
          <stop offset="0" stopColor={hi} />
          <stop offset="0.45" stopColor={mid} />
          <stop offset="1" stopColor={lo} />
        </radialGradient>
        <linearGradient id={`c${id}`} x1="0" x2="1">
          <stop offset="0" stopColor="#b45309" />
          <stop offset="0.5" stopColor="#fde68a" />
          <stop offset="1" stopColor="#b45309" />
        </linearGradient>
      </defs>
      <path d="M15 1.5c-2.4 0-3.6 1.6-3.6 3.2" fill="none" stroke="#d4a017" strokeWidth="1.4" strokeLinecap="round" />
      <rect x="11" y="4.4" width="8" height="5" rx="1.4" fill={`url(#c${id})`} />
      <circle cx="15" cy="24" r="14" fill={`url(#b${id})`} />
      <path d="M2.6 21.5c4.4 2.6 20.4 2.6 24.8 0" fill="none" stroke="#fff" strokeOpacity="0.28" strokeWidth="1.6" />
      <path d="M3.4 28.5c4.2 2.2 19 2.2 23.2 0" fill="none" stroke="#fde68a" strokeOpacity="0.45" strokeWidth="1.1" strokeDasharray="1.6 2.4" />
      <ellipse cx="10" cy="17.5" rx="4.2" ry="2.6" transform="rotate(-32 10 17.5)" fill="#fff" fillOpacity="0.55" />
    </svg>
  );
}

export function SantaHat({ className = "" }) {
  const id = sid(useId());
  return (
    <svg viewBox="0 0 150 120" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`r${id}`} x1="0.1" y1="0.9" x2="0.9" y2="0.1">
          <stop offset="0" stopColor="#991b1b" />
          <stop offset="0.45" stopColor="#dc2626" />
          <stop offset="1" stopColor="#ef4444" />
        </linearGradient>
        <radialGradient id={`f${id}`} cx="0.4" cy="0.3" r="0.9">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.7" stopColor="#f1f5f9" />
          <stop offset="1" stopColor="#cbd5e1" />
        </radialGradient>
      </defs>
      {/* bóng đổ xuống thẻ */}
      <ellipse cx="70" cy="107" rx="52" ry="5" fill="#000" fillOpacity="0.16" />
      {/* thân nón */}
      <path d="M20 92C26 58 50 28 90 20c20-4 36 4 42 24-8-6-19-7-27-1 3 17 7 33 13 49Z" fill={`url(#r${id})`} />
      <path d="M90 20c18-2 32 7 38 22-6-3-13-3-19 0-4-9-10-16-19-22Z" fill="#7f1d1d" fillOpacity="0.45" />
      <path d="M34 88C40 62 58 40 84 30" fill="none" stroke="#fff" strokeOpacity="0.18" strokeWidth="5" strokeLinecap="round" />
      {/* quả bông ở chóp */}
      <g fill={`url(#f${id})`}>
        <circle cx="132" cy="48" r="11" />
        <circle cx="125" cy="44" r="5" />
        <circle cx="139" cy="44" r="5" />
        <circle cx="136" cy="55" r="5" />
        <circle cx="127" cy="55" r="5" />
      </g>
      {/* vành lông trắng */}
      <rect x="8" y="82" width="124" height="24" rx="12" fill={`url(#f${id})`} />
      <g fill="#ffffff">
        {[16, 30, 44, 58, 72, 86, 100, 114, 126].map((x, i) => (
          <circle key={x} cx={x} cy={i % 2 ? 83 : 84.5} r={i % 2 ? 6 : 5.4} />
        ))}
      </g>
      <g fill="#e2e8f0">
        {[22, 38, 54, 70, 86, 102, 118].map((x) => (
          <circle key={x} cx={x} cy="104" r="4.6" />
        ))}
      </g>
    </svg>
  );
}

export function Holly({ className = "" }) {
  const id = sid(useId());
  return (
    <svg viewBox="0 0 90 56" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`l${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#4ade80" />
          <stop offset="0.5" stopColor="#15803d" />
          <stop offset="1" stopColor="#14532d" />
        </linearGradient>
        <radialGradient id={`e${id}`} cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#fecaca" />
          <stop offset="0.4" stopColor="#dc2626" />
          <stop offset="1" stopColor="#7f1d1d" />
        </radialGradient>
      </defs>
      <path d="M44 30C36 20 22 14 4 16l7 5-6 6 9 1-4 8 9-2 1 9c9-4 18-9 24-13Z" fill={`url(#l${id})`} />
      <path d="M44 30C52 18 66 10 86 10l-6 6 7 5-9 2 4 8-9-1-1 9c-10-2-19-6-26-9Z" fill={`url(#l${id})`} />
      <path d="M44 30C34 24 22 21 10 21M44 30C56 22 68 17 80 15" fill="none" stroke="#052e16" strokeOpacity="0.45" strokeWidth="1.2" />
      {[
        [44, 31],
        [51, 36],
        [38, 37],
      ].map(([cx, cy]) => (
        <g key={`${cx}-${cy}`}>
          <circle cx={cx} cy={cy} r="6" fill={`url(#e${id})`} />
          <circle cx={cx - 2} cy={cy - 2} r="1.6" fill="#fff" fillOpacity="0.7" />
        </g>
      ))}
    </svg>
  );
}

/** Dây châu treo ở đầu trang. */
export function XmasGarland() {
  const items = [
    { x: 8, len: 12, color: "green" },
    { x: 24, len: 26, color: "red" },
    { x: 40, len: 16, color: "gold" },
    { x: 50, len: 32, color: "red" },
    { x: 60, len: 16, color: "gold" },
    { x: 76, len: 26, color: "green" },
    { x: 92, len: 12, color: "red" },
  ];
  return (
    <div className="xmas-garland" aria-hidden="true">
      <svg className="xmas-garland__wire" viewBox="0 0 100 20" preserveAspectRatio="none">
        <path d="M0 2Q50 22 100 2" fill="none" />
      </svg>
      {items.map((it, i) => (
        <span
          key={it.x}
          className={`xmas-garland__drop${i === 0 || i === items.length - 1 ? " is-edge" : ""}`}
          style={{
            left: `${it.x}%`,
            top: `${(2 + 40 * (it.x / 100) * (1 - it.x / 100)) * 1.2}px`,
            "--len": `${it.len}px`,
            "--sway": `${3.2 + (i % 3) * 0.7}s`,
            "--delay": `${-i * 0.6}s`,
          }}
        >
          <Bauble color={it.color} />
        </span>
      ))}
    </div>
  );
}

export function XmasSnow() {
  return <div className="xmas-snow" aria-hidden="true" />;
}

export function XmasGreeting({ isVi }) {
  return (
    <p className="xmas-greeting">
      <Snowflake size={14} aria-hidden="true" />
      {isVi ? "Giáng sinh an lành · Năm mới hạnh phúc" : "Merry Christmas · Happy New Year"}
      <Snowflake size={14} aria-hidden="true" />
    </p>
  );
}
