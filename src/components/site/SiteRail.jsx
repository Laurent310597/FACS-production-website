import { useEffect, useRef } from "react";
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

// Hình thanh: chữ nhật bo góc, mép phải phồng lên (sóng) tại tâm mục đang chọn; c < 0 → không có sóng.
const R = 24;
const BUMP = 9;
const HALF = 36;
function railPath(w, h, c) {
  const r = Math.min(R, w / 2, h / 2);
  let right = `V${h - r}`;
  if (c >= 0) {
    const y = Math.min(Math.max(c, r + HALF), h - r - HALF);
    right = `V${y - HALF} C${w} ${y - HALF + 16} ${w + BUMP} ${y - 15} ${w + BUMP} ${y} C${w + BUMP} ${y + 15} ${w} ${y + HALF - 16} ${w} ${y + HALF} V${h - r}`;
  }
  return `M${r} 0 H${w - r} A${r} ${r} 0 0 1 ${w} ${r} ${right} A${r} ${r} 0 0 1 ${w - r} ${h} H${r} A${r} ${r} 0 0 1 0 ${h - r} V${r} A${r} ${r} 0 0 1 ${r} 0 Z`;
}
// Đoạn viền sáng neon quanh chỗ phồng.
function glowPath(w, h, c) {
  if (c < 0) return "";
  const r = Math.min(R, w / 2, h / 2);
  const y = Math.min(Math.max(c, r + HALF), h - r - HALF);
  const a = Math.max(r, y - HALF - 26);
  const b = Math.min(h - r, y + HALF + 26);
  return `M${w} ${a} V${y - HALF} C${w} ${y - HALF + 16} ${w + BUMP} ${y - 15} ${w + BUMP} ${y} C${w + BUMP} ${y + 15} ${w} ${y + HALF - 16} ${w} ${y + HALF} V${b}`;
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

  // Neon wave: đo kích thước thanh + vị trí mục đang chọn; chỗ phồng trượt theo (lò xo) khi chuyển trang.
  const panelRef = useRef(null);
  const w = useMotionValue(62);
  const h = useMotionValue(420);
  const cy = useMotionValue(-1);
  const shape = useTransform([w, h, cy], ([ww, hh, c]) => railPath(ww, hh, c));
  const glow = useTransform([w, h, cy], ([ww, hh, c]) => glowPath(ww, hh, c));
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
  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return undefined;
    const item = panel.querySelector(".site-rail__item.is-active");
    const target = item ? item.offsetTop + item.offsetHeight / 2 - panel.scrollTop : -1;
    if (cy.get() < 0 || target < 0 || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      cy.set(target);
      return undefined;
    }
    const ctl = animate(cy, target, { type: "spring", stiffness: 210, damping: 24, mass: 0.9 });
    return () => ctl.stop();
  }, [cy, pathname]);

  // CMS và trang thẻ danh thiếp số (/card) không có thanh điều khiển.
  if (pathname.startsWith("/admin") || pathname.startsWith("/card/")) return null;
  const light = theme === "light";

  return (
    <aside className="site-rail" aria-label={isVi ? "Bảng điều khiển" : "Control panel"}>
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
        <motion.path className="site-rail__glow" d={glow} />
      </svg>
      <div className="site-rail__panel" ref={panelRef}>
        <nav className="site-rail__nav">
          {railItems(isVi).map(([to, label]) => {
            const Icon = ICONS[to];
            const active = isActive(pathname, to);
            return (
              <Link key={to} to={to} className={`site-rail__item${active ? " is-active" : ""}`} aria-current={active ? "page" : undefined} aria-label={label}>
                {active && <motion.span layoutId="site-rail-active" className="site-rail__pill" transition={{ type: "spring", stiffness: 420, damping: 36 }} />}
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
