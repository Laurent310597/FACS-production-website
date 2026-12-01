import { useEffect, useRef, useState } from "react";
import { animate, motion, useMotionValue, useTransform } from "framer-motion";
import { Briefcase, CalendarRange, Factory, Home, Info, Mail, Moon, Newspaper, Search, Sun, Users, Wrench } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useLanguage } from "../LanguageContext";
import { openSiteSearch, setSiteTheme, useSiteTheme } from "./siteTheme";

const ICONS = { "/": Home, "/about": Info, "/services": Briefcase, "/industries": Factory, "/insights": Newspaper, "/legal-calendar": CalendarRange, "/tools": Wrench, "/careers": Users, "/contact": Mail };

function railItems(isVi) {
  return [
    ["/", isVi ? "Trang chủ" : "Home"],
    ["/about", isVi ? "Giới thiệu" : "About"],
    ["/services", isVi ? "Dịch vụ" : "Services"],
    ["/industries", isVi ? "Lĩnh vực" : "Industries"],
    ["/insights", isVi ? "Góc nhìn" : "Insights"],
    ["/legal-calendar", isVi ? "Lịch pháp lý" : "Legal Calendar"],
    ["/tools", isVi ? "Tiện ích" : "Tools"],
    ["/careers", isVi ? "Tuyển dụng" : "Careers"],
    ["/contact", isVi ? "Liên hệ" : "Contact"],
  ];
}

// Hình thanh: chữ nhật bo góc; mép phải phồng lên (sóng neon) tại tâm mục đang được rê, độ phồng = BUMP × amp.
const R = 24;
const BUMP = 9;
const HALF = 34;
function bumpSeg(w, y, k) {
  return `V${y - HALF} C${w} ${y - HALF + 16} ${w + k} ${y - 15} ${w + k} ${y} C${w + k} ${y + 15} ${w} ${y + HALF - 16} ${w} ${y + HALF}`;
}
function clampY(c, h, r) {
  return Math.min(Math.max(c, r + HALF), h - r - HALF);
}
function railPath(w, h, c, amp) {
  const r = Math.min(R, w / 2, h / 2);
  const right = amp > 0.001 ? `${bumpSeg(w, clampY(c, h, r), BUMP * amp)} V${h - r}` : `V${h - r}`;
  return `M${r} 0 H${w - r} A${r} ${r} 0 0 1 ${w} ${r} ${right} A${r} ${r} 0 0 1 ${w - r} ${h} H${r} A${r} ${r} 0 0 1 0 ${h - r} V${r} A${r} ${r} 0 0 1 ${r} 0 Z`;
}
// Đoạn viền sáng neon quanh chỗ phồng.
function glowPath(w, h, c, amp) {
  if (amp <= 0.001) return "";
  const r = Math.min(R, w / 2, h / 2);
  const y = clampY(c, h, r);
  return `M${w} ${Math.max(r, y - HALF - 26)} ${bumpSeg(w, y, BUMP * amp)} V${Math.min(h - r, y + HALF + 26)}`;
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

  // Neon wave: chỉ khi rê chuột / Tab vào thanh. Mép phải phồng lên tại mục đang rê và trượt (lò xo) theo con trỏ;
  // rời thanh thì chỗ phồng xẹp hẳn (kể cả mục đang chọn).
  const panelRef = useRef(null);
  const w = useMotionValue(62);
  const h = useMotionValue(420);
  const cy = useMotionValue(0);
  const amp = useMotionValue(0);
  const shape = useTransform([w, h, cy, amp], ([ww, hh, c, a]) => railPath(ww, hh, c, a));
  const glow = useTransform([w, h, cy, amp], ([ww, hh, c, a]) => glowPath(ww, hh, c, a));
  const ctl = useRef({});
  // Khung chọn (viền xanh) đi theo mục đang rê khi thanh mở; rời thanh → quay về mục đã chọn (trang hiện tại).
  const [hoverTo, setHoverTo] = useState(null);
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
  const reduce = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const wave = (target) => {
    const item = target instanceof Element ? target.closest(".site-rail__item") : null;
    const panel = panelRef.current;
    if (!item || !panel) return;
    const y = item.offsetTop + item.offsetHeight / 2 - panel.scrollTop;
    ctl.current.cy?.stop();
    if (amp.get() < 0.05 || reduce()) cy.set(y);
    else ctl.current.cy = animate(cy, y, { type: "spring", stiffness: 300, damping: 28, mass: 0.8 });
    ctl.current.amp?.stop();
    ctl.current.amp = reduce() ? (amp.set(1), null) : animate(amp, 1, { type: "spring", stiffness: 320, damping: 24 });
  };
  const calm = () => {
    ctl.current.amp?.stop();
    ctl.current.amp = reduce() ? (amp.set(0), null) : animate(amp, 0, { duration: 0.35, ease: [0.4, 0, 0.2, 1] });
  };

  const activeTo = railItems(isVi).find(([to]) => isActive(pathname, to))?.[0] ?? null;

  // CMS và trang thẻ danh thiếp số (/card) không có thanh điều khiển.
  if (pathname.startsWith("/admin") || pathname.startsWith("/card/")) return null;
  const light = theme === "light";

  return (
    <aside
      className="site-rail"
      aria-label={isVi ? "Bảng điều khiển" : "Control panel"}
      onPointerOver={(e) => wave(e.target)}
      onPointerLeave={() => {
        calm();
        setHoverTo(null);
      }}
      onFocus={(e) => wave(e.target)}
      onBlur={(e) => {
        if (e.currentTarget.contains(e.relatedTarget)) return;
        calm();
        setHoverTo(null);
      }}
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
        <motion.path className="site-rail__glow" d={glow} style={{ opacity: amp }} />
      </svg>
      <div className="site-rail__panel" ref={panelRef}>
        <nav className="site-rail__nav">
          {railItems(isVi).map(([to, label]) => {
            const Icon = ICONS[to];
            const active = isActive(pathname, to);
            const framed = (hoverTo ?? activeTo) === to;
            return (
              <Link
                key={to}
                to={to}
                className={`site-rail__item${active ? " is-active" : ""}${framed ? " is-framed" : ""}`}
                aria-current={active ? "page" : undefined}
                aria-label={label}
                onMouseEnter={() => setHoverTo(to)}
                onFocus={() => setHoverTo(to)}
              >
                {framed && <motion.span layoutId="site-rail-active" className="site-rail__pill" transition={{ type: "spring", stiffness: 380, damping: 30, mass: 0.9 }} />}
                <span className="site-rail__icon"><Icon size={19} strokeWidth={1.9} /></span>
                <span className="site-rail__label">{label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="site-rail__sep" />

        <button type="button" className="site-rail__item" onClick={openSiteSearch} aria-label={isVi ? "Tìm kiếm" : "Search"}>
          <span className="site-rail__icon"><Search size={19} strokeWidth={1.9} /></span>
          <span className="site-rail__label">{isVi ? "Tìm kiếm" : "Search"}</span>
        </button>

        <button
          type="button"
          className="site-rail__item site-rail__theme"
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
