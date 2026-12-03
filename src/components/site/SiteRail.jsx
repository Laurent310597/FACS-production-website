import { useEffect, useRef, useState } from "react";
import { animate, motion, useMotionValue, useTransform } from "framer-motion";
import { Briefcase, CalendarRange, Factory, Home, Info, Mail, Moon, Newspaper, Search, Sun, Users, Wrench } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useLanguage } from "../LanguageContext";
import { openSiteSearch, setSiteTheme, useSiteTheme } from "./siteTheme";
import { prefersReducedMotion, slideEdges } from "./liquidSlide";

const ICONS = { "/": Home, "/about": Info, "/services": Briefcase, "/industries": Factory, "/insights": Newspaper, "/legal-calendar": CalendarRange, "/tools": Wrench, "/careers": Users, "/contact": Mail };

function railItems(isVi) {
  return [
    ["/", isVi ? "Trang chủ" : "Home"],
    ["/about", isVi ? "Giới thiệu" : "About"],
    ["/services", isVi ? "Dịch vụ" : "Services"],
    ["/industries", isVi ? "Lĩnh vực" : "Industries"],
    ["/insights", isVi ? "Góc nhìn" : "Insights"],
    ["/legal-calendar", isVi ? "Lịch pháp lý" : "Legal Calendar"],
    ["/tools", isVi ? "Tiện ích" : "Resources"],
    ["/careers", isVi ? "Tuyển dụng" : "Careers"],
    ["/contact", isVi ? "Liên hệ" : "Contact"],
  ];
}

// Hình thanh: chữ nhật bo góc; mép phải phồng lên (sóng neon) quanh khung chọn.
// Mép phải được dựng theo một "đường chuông" mượt x(y) = w + k·bell((y − c)/half): liên tục ở mọi vị trí,
// nên ở mục đầu / cuối, sóng dồn vào góc bo và làm góc "phồng" theo một cách tự nhiên, không bị lệch hay gãy.
// Sóng ăn theo khung: khung giãn khi trượt → sóng dài và cao hơn; dừng → thu gọn.
const R = 24;
const ITEM = 42;
const STEP = 3;
function bumpGeom(fh, amp) {
  const s = Math.max(0, fh - ITEM);
  return { half: 34 + s / 2, k: (9 + Math.min(s, 90) * 0.07) * amp };
}
const bell = (u) => (Math.abs(u) >= 1 ? 0 : Math.cos((Math.PI * u) / 2) ** 2);
const f1 = (n) => Math.round(n * 10) / 10;
// Các điểm của mép phải từ y0 → y1 (đã gồm độ phồng).
function edgePoints(w, y0, y1, c, half, k) {
  const pts = [];
  const n = Math.max(1, Math.ceil((y1 - y0) / STEP));
  for (let i = 0; i <= n; i++) {
    const y = y0 + ((y1 - y0) * i) / n;
    pts.push(`${f1(w + k * bell((y - c) / half))} ${f1(y)}`);
  }
  return pts;
}
function railPath(w, h, c, fh, amp) {
  const r = Math.min(R, w / 2, h / 2);
  if (amp <= 0.001) {
    return `M${r} 0 H${w - r} A${r} ${r} 0 0 1 ${w} ${r} V${h - r} A${r} ${r} 0 0 1 ${w - r} ${h} H${r} A${r} ${r} 0 0 1 0 ${h - r} V${r} A${r} ${r} 0 0 1 ${r} 0 Z`;
  }
  const { half, k } = bumpGeom(fh, amp);
  const ot = k * bell((r - c) / half); // góc trên phải dịch ra theo sóng
  const ob = k * bell((h - r - c) / half); // góc dưới phải
  const edge = edgePoints(w, r, h - r, c, half, k);
  return `M${r} 0 H${f1(w + ot - r)} A${r} ${r} 0 0 1 ${f1(w + ot)} ${r} L${edge.join(" L")} A${r} ${r} 0 0 1 ${f1(w + ob - r)} ${h} H${r} A${r} ${r} 0 0 1 0 ${h - r} V${r} A${r} ${r} 0 0 1 ${r} 0 Z`;
}
// Đoạn viền sáng neon quanh chỗ phồng (ôm sang góc khi sóng ở mục đầu / cuối).
function glowPath(w, h, c, fh, amp) {
  if (amp <= 0.001) return "";
  const r = Math.min(R, w / 2, h / 2);
  const { half, k } = bumpGeom(fh, amp);
  const y0 = Math.max(r, c - half - 22);
  const y1 = Math.min(h - r, c + half + 22);
  const edge = edgePoints(w, y0, y1, c, half, k);
  const ot = k * bell((r - c) / half);
  const ob = k * bell((h - r - c) / half);
  const head = y0 <= r ? `M${f1(w + ot - r)} 0 A${r} ${r} 0 0 1 ${edge[0]} L` : "M";
  const tail = y1 >= h - r ? ` A${r} ${r} 0 0 1 ${f1(w + ob - r)} ${h}` : "";
  return `${head}${edge.join(" L")}${tail}`;
}

const isActive = (pathname, to) => (to === "/" ? pathname === "/" : pathname === to || pathname.startsWith(`${to}/`));

/**
 * Thanh điều khiển bên trái (màn hình ≥ 1280px): điều hướng nhanh tới các trang, Tìm nhanh và chuyển Sáng/Tối.
 * Thu gọn còn biểu tượng; rê chuột hoặc dùng bàn phím (Tab) thì mở rộng hiện tên trang.
 */
export default function SiteRail() {
  const { pathname } = useLocation();
  const { language } = useLanguage();
  const theme = useSiteTheme();
  const isVi = language === "vi";

  // Một khung chọn duy nhất (viền xanh kính) trượt kiểu chất lỏng giữa các mục: hai mép chạy bằng lò xo riêng.
  // Khi thanh mở, khung đi theo mục đang rê; rời thanh → quay về mục của trang hiện tại (chỉ "dừng" khi bấm chọn).
  // Neon wave: mép phải phồng lên đúng tâm khung, chỉ khi đang rê / Tab trong thanh; rời thanh thì xẹp hẳn.
  const panelRef = useRef(null);
  const w = useMotionValue(62);
  const h = useMotionValue(420);
  const fTop = useMotionValue(0);
  const fBot = useMotionValue(0);
  const fH = useTransform([fTop, fBot], ([a, b]) => Math.max(30, b - a));
  const cy = useTransform([fTop, fBot], ([a, b]) => (a + b) / 2);
  const amp = useMotionValue(0);
  const pillOn = useMotionValue(0);
  const shape = useTransform([w, h, cy, fH, amp], ([ww, hh, c, fh, a]) => railPath(ww, hh, c, fh, a));
  const glow = useTransform([w, h, cy, fH, amp], ([ww, hh, c, fh, a]) => glowPath(ww, hh, c, fh, a));
  const ampCtl = useRef(null);
  const [hoverKey, setHoverKey] = useState(null);
  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return undefined;
    const size = () => {
      w.set(panel.offsetWidth);
      h.set(panel.offsetHeight);
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(panel);
    return () => ro.disconnect();
  }, [w, h, pathname]);
  const ampTarget = useRef(0);
  const setAmp = (v) => {
    ampTarget.current = v;
    ampCtl.current?.stop();
    if (prefersReducedMotion()) amp.set(v);
    else ampCtl.current = animate(amp, v, v ? { type: "spring", stiffness: 220, damping: 26, mass: 0.9 } : { duration: 0.5, ease: [0.22, 1, 0.36, 1] });
  };
  // pointerover nổ ra cho từng phần tử con (biểu tượng, nhãn) → chỉ xử lý khi thật sự sang MỤC khác,
  // tránh khởi động lại lò xo liên tục khi rê nhanh.
  const hoverRef = useRef(null);
  const onEnterItem = (target) => {
    const item = target instanceof Element ? target.closest(".site-rail__item") : null;
    const key = item?.dataset.key;
    if (!key || key === hoverRef.current) return;
    hoverRef.current = key;
    setHoverKey(key);
    if (ampTarget.current !== 1) setAmp(1);
  };
  const onLeaveRail = () => {
    hoverRef.current = null;
    setAmp(0);
    setHoverKey(null);
  };

  const activeTo = railItems(isVi).find(([to]) => isActive(pathname, to))?.[0] ?? null;
  const frameKey = hoverKey ?? activeTo;
  const placed = useRef(false);
  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return undefined;
    const el = frameKey ? panel.querySelector(`[data-key="${frameKey}"]`) : null;
    if (!el) {
      pillOn.set(0);
      placed.current = false;
      return undefined;
    }
    const stop = slideEdges(fTop, fBot, el.offsetTop, el.offsetTop + el.offsetHeight, { instant: !placed.current });
    placed.current = true;
    pillOn.set(1);
    return stop;
  }, [frameKey, isVi, fTop, fBot, pillOn]);

  // CMS và trang thẻ danh thiếp số (/card) không có thanh điều khiển.
  if (pathname.startsWith("/admin") || pathname.startsWith("/card/")) return null;
  const light = theme === "light";

  return (
    <aside
      className="site-rail"
      aria-label={isVi ? "Bảng điều khiển" : "Control panel"}
      onPointerOver={(e) => onEnterItem(e.target)}
      onPointerLeave={onLeaveRail}
      onFocus={(e) => onEnterItem(e.target)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && onLeaveRail()}
    >
      <svg className="site-rail__shape" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id="site-rail-neon" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" className="site-rail__neon-0" />
            <stop offset="0.3" className="site-rail__neon-1" />
            <stop offset="0.7" className="site-rail__neon-1" />
            <stop offset="1" className="site-rail__neon-0" />
          </linearGradient>
          <linearGradient id="site-rail-fill" x1="0" y1="0" x2="0.35" y2="1">
            <stop offset="0" className="site-rail__fill-a" />
            <stop offset="1" className="site-rail__fill-b" />
          </linearGradient>
        </defs>
        <motion.path className="site-rail__fill" d={shape} />
        <motion.path className="site-rail__line" d={shape} />
        <motion.path className="site-rail__halo" d={glow} style={{ opacity: amp }} />
        <motion.path className="site-rail__glow" d={glow} style={{ opacity: amp }} />
      </svg>
      <div className="site-rail__panel" ref={panelRef}>
        <motion.span className="site-rail__pill" aria-hidden="true" style={{ y: fTop, height: fH, opacity: pillOn }} />
        <nav className="site-rail__nav">
          {railItems(isVi).map(([to, label], i) => {
            const Icon = ICONS[to];
            const active = isActive(pathname, to);
            const framed = frameKey === to;
            return (
              <Link
                key={to}
                to={to}
                className={`site-rail__item${active ? " is-active" : ""}${framed ? " is-framed" : ""}`}
                aria-current={active ? "page" : undefined}
                aria-label={label}
                data-key={to}
                style={{ "--i": i }}
              >
                <span className="site-rail__icon"><Icon size={19} strokeWidth={1.9} /></span>
                <span className="site-rail__label">{label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="site-rail__sep" />

        <button type="button" className={`site-rail__item${frameKey === "search" ? " is-framed" : ""}`} data-key="search" style={{ "--i": 9 }} onClick={openSiteSearch} aria-label={isVi ? "Tìm kiếm" : "Search"}>
          <span className="site-rail__icon"><Search size={19} strokeWidth={1.9} /></span>
          <span className="site-rail__label">{isVi ? "Tìm kiếm" : "Search"}</span>
        </button>

        <button
          type="button"
          className={`site-rail__item site-rail__theme${frameKey === "theme" ? " is-framed" : ""}`}
          data-key="theme"
          style={{ "--i": 10 }}
          onClick={() => setSiteTheme(light ? "dark" : "light")}
          aria-label={light ? (isVi ? "Chuyển sang chế độ tối" : "Switch to dark mode") : (isVi ? "Chuyển sang chế độ sáng" : "Switch to light mode")}
          aria-pressed={!light}
        >
          <span className="site-rail__icon">{light ? <Sun size={19} strokeWidth={1.9} /> : <Moon size={19} strokeWidth={1.9} />}</span>
          <span className="site-rail__label site-rail__switch">
            <span>{isVi ? "Sáng" : "Light"}</span>
            <span className={`site-rail__track${light ? "" : " is-dark"}`}><span className="site-rail__knob" /></span>
            <span>{isVi ? "Tối" : "Dark"}</span>
          </span>
        </button>
      </div>
    </aside>
  );
}
