import { useEffect, useLayoutEffect, useRef } from "react";
import { animate, motion } from "framer-motion";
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

// Viền neon của thanh: hình chữ nhật bo góc, mép phải phồng lên thành một “sóng” êm quanh nút đang chọn (tâm cy).
const BUMP_H = 30; // nửa chiều cao vùng phồng
const BUMP_D = 9; // độ phồng ra ngoài
function outlinePath(w, h, cy, r = 24) {
  const x0 = 0.5;
  const y0 = 0.5;
  const x1 = w - 0.5;
  const y1 = h - 0.5;
  const c = Math.min(Math.max(cy, r + BUMP_H), h - r - BUMP_H);
  return [
    `M ${x0 + r} ${y0}`,
    `H ${x1 - r}`,
    `A ${r} ${r} 0 0 1 ${x1} ${y0 + r}`,
    `V ${c - BUMP_H}`,
    `C ${x1} ${c - BUMP_H / 2} ${x1 + BUMP_D} ${c - BUMP_H / 2} ${x1 + BUMP_D} ${c}`,
    `C ${x1 + BUMP_D} ${c + BUMP_H / 2} ${x1} ${c + BUMP_H / 2} ${x1} ${c + BUMP_H}`,
    `V ${y1 - r}`,
    `A ${r} ${r} 0 0 1 ${x1 - r} ${y1}`,
    `H ${x0 + r}`,
    `A ${r} ${r} 0 0 1 ${x0} ${y1 - r}`,
    `V ${y0 + r}`,
    `A ${r} ${r} 0 0 1 ${x0 + r} ${y0}`,
    "Z",
  ].join(" ");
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
  // Neon wave: viền neon phồng quanh nút đang chọn; khi đổi trang, chỗ phồng trượt mềm (lò xo) sang nút mới.
  const panelRef = useRef(null);
  const navRef = useRef(null);
  const fillRef = useRef(null);
  const glowRef = useRef(null);
  const lineRef = useRef(null);
  const geo = useRef({ cy: null, anim: null });
  const draw = () => {
    const panel = panelRef.current;
    if (!panel || geo.current.cy == null) return;
    const d = outlinePath(panel.offsetWidth, panel.offsetHeight, geo.current.cy);
    for (const el of [fillRef.current, glowRef.current, lineRef.current]) el?.setAttribute("d", d);
  };
  useLayoutEffect(() => {
    const panel = panelRef.current;
    const el = navRef.current?.querySelector(".site-rail__item.is-active");
    if (!panel) return;
    if (!el) {
      geo.current.cy = null;
      for (const p of [fillRef.current, glowRef.current, lineRef.current]) p?.setAttribute("d", "");
      return;
    }
    const target = el.getBoundingClientRect().top - panel.getBoundingClientRect().top + el.offsetHeight / 2;
    const from = geo.current.cy;
    geo.current.anim?.stop();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (from == null || reduce) {
      geo.current.cy = target;
      draw();
    } else {
      geo.current.anim = animate(from, target, {
        type: "spring",
        stiffness: 260,
        damping: 26,
        onUpdate: (v) => {
          geo.current.cy = v;
          draw();
        },
      });
    }
  }, [pathname]);
  useEffect(() => {
    const panel = panelRef.current;
    if (!panel || typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(draw);
    ro.observe(panel);
    return () => {
      ro.disconnect();
      geo.current.anim?.stop();
    };
  }, [pathname.startsWith("/admin") || pathname.startsWith("/card/")]);
  // CMS và trang thẻ danh thiếp số (/card) không có thanh điều khiển.
  if (pathname.startsWith("/admin") || pathname.startsWith("/card/")) return null;
  const light = theme === "light";

  return (
    <aside className="site-rail" aria-label={isVi ? "Bảng điều khiển" : "Control panel"}>
      <svg className="site-rail__shape site-rail__shape--fill" aria-hidden="true"><path ref={fillRef} /></svg>
      <div className="site-rail__panel" ref={panelRef}>
        <nav className="site-rail__nav" ref={navRef}>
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
      <svg className="site-rail__shape site-rail__shape--line" aria-hidden="true">
        <path ref={glowRef} className="site-rail__neon-glow" />
        <path ref={lineRef} className="site-rail__neon-core" />
      </svg>
    </aside>
  );
}
