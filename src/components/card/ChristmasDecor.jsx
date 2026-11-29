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

export function ChristmasTree({ className = "" }) {
  const id = sid(useId());
  const tiers = [
    { d: "M50 50 10 100Q50 112 90 100Z", snow: "M10 100Q50 112 90 100" },
    { d: "M50 30 20 72Q50 82 80 72Z", snow: "M20 72Q50 82 80 72" },
    { d: "M50 14 30 46Q50 53 70 46Z", snow: "M30 46Q50 53 70 46" },
  ];
  const balls = [
    [38, 60, "#dc2626"], [62, 64, "#f59e0b"], [50, 42, "#ef4444"], [28, 90, "#f59e0b"],
    [70, 92, "#dc2626"], [52, 84, "#38bdf8"], [42, 74, "#38bdf8"], [60, 50, "#38bdf8"],
  ];
  return (
    <svg viewBox="0 0 100 130" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`t${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#22c55e" />
          <stop offset="0.55" stopColor="#15803d" />
          <stop offset="1" stopColor="#14532d" />
        </linearGradient>
        <radialGradient id={`s${id}`}>
          <stop offset="0" stopColor="#fef9c3" />
          <stop offset="0.6" stopColor="#facc15" />
          <stop offset="1" stopColor="#ca8a04" />
        </radialGradient>
      </defs>
      <ellipse cx="50" cy="124" rx="40" ry="4" fill="#000" fillOpacity="0.14" />
      <rect x="44" y="104" width="12" height="16" rx="2" fill="#78350f" />
      {tiers.map((t) => (
        <g key={t.d}>
          <path d={t.d} fill={`url(#t${id})`} />
          <path d={t.snow} fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
        </g>
      ))}
      <path d="M30 58Q50 70 68 56M22 84Q50 98 78 82" fill="none" stroke="#fde68a" strokeWidth="1.3" strokeDasharray="2 3" />
      {balls.map(([cx, cy, fill]) => (
        <g key={`${cx}-${cy}`}>
          <circle cx={cx} cy={cy} r="3.4" fill={fill} />
          <circle cx={cx - 1} cy={cy - 1.1} r="1" fill="#fff" fillOpacity="0.75" />
        </g>
      ))}
      <path className="xmas-star" d="M50 2l3.5 7.2 7.9 1.1-5.7 5.6 1.3 7.9L50 20l-7 3.8 1.3-7.9-5.7-5.6 7.9-1.1Z" fill={`url(#s${id})`} />
      {/* hộp quà */}
      <rect x="62" y="108" width="20" height="15" rx="2" fill="#dc2626" />
      <rect x="70" y="108" width="4" height="15" fill="#fde68a" />
      <path d="M72 108c-6-6-10-1-5 0M72 108c6-6 10-1 5 0" fill="none" stroke="#fde68a" strokeWidth="2" />
      <rect x="16" y="112" width="16" height="11" rx="2" fill="#16a34a" />
      <rect x="22.5" y="112" width="3" height="11" fill="#fef2f2" />
    </svg>
  );
}

export function Reindeer({ className = "" }) {
  const id = sid(useId());
  return (
    <svg viewBox="0 0 124 112" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`d${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b07a4c" />
          <stop offset="1" stopColor="#7a4a26" />
        </linearGradient>
      </defs>
      <ellipse cx="70" cy="106" rx="44" ry="4" fill="#000" fillOpacity="0.14" />
      {/* gạc */}
      <g fill="none" stroke="#6b4a2e" strokeWidth="2.6" strokeLinecap="round">
        <path d="M31 22C30 14 34 8 41 3M34 13 28 7M37 8l-1-6" />
        <path d="M27 22c-3-7-5-12-3-18M24 12l-6-4" strokeOpacity="0.75" />
      </g>
      {/* chân sau (xa) */}
      <g stroke="#6f4322" strokeWidth="5" strokeLinecap="round">
        <path d="M90 70 93 100" />
        <path d="M52 70 50 100" />
      </g>
      {/* thân + cổ + đầu */}
      <path d="M42 54C44 42 84 38 98 48c8 6 7 18-2 23-14 7-42 7-50-1-5-5-6-11-4-16Z" fill={`url(#d${id})`} />
      <path d="M45 58C41 47 35 39 31 33l10-5c4 8 9 15 14 21Z" fill={`url(#d${id})`} />
      <path d="M36 25c-6-5-16-3-22 5-4 4-3 9 3 9 7 0 14-3 21-7Z" fill={`url(#d${id})`} />
      <path d="M33 22c4-6 10-6 8 0Z" fill="#8b5a30" />
      <ellipse cx="72" cy="69" rx="20" ry="4.5" fill="#f1d9b5" fillOpacity="0.55" />
      <circle cx="104" cy="50" r="4" fill="#fff7ed" />
      <circle cx="25" cy="27.5" r="1.7" fill="#1c1006" />
      <circle cx="13" cy="35" r="2.8" fill="#3b2416" />
      {/* khăn quàng */}
      <path d="M33 37c5 4 12 5 17 1l2 5c-6 4-15 3-21-1Z" fill="#dc2626" />
      <path d="M44 41c1 6 0 11-3 15l5 1c3-5 3-10 2-15Z" fill="#b91c1c" />
      <path d="M41 50h5.5M42 54h5" stroke="#16a34a" strokeWidth="1.6" />
      {/* chân trước (gần) */}
      <g stroke="#7a4a26" strokeWidth="5.4" strokeLinecap="round">
        <path d="M58 72 57 101" />
        <path d="M86 72 88 101" />
      </g>
      <g fill="#2b1a0e">
        <rect x="54" y="100" width="7" height="4" rx="1.5" />
        <rect x="85" y="100" width="7" height="4" rx="1.5" />
      </g>
    </svg>
  );
}

/** Cảnh tuyết dưới thẻ: cây thông bên trái, tuần lộc bên phải, lời nhắc chạm thẻ ở giữa. */
export function XmasScene({ children }) {
  return (
    <div className="xmas-scene">
      <svg className="xmas-scene__ground" viewBox="0 0 400 30" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 30V16C40 6 80 4 130 10s110 10 160 2 90-6 110 4v18Z" />
      </svg>
      <ChristmasTree className="xmas-scene__tree" />
      <Reindeer className="xmas-scene__deer" />
      <div className="xmas-scene__text">{children}</div>
    </div>
  );
}
