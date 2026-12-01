import { motion } from "framer-motion";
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
  // CMS và trang thẻ danh thiếp số (/card) không có thanh điều khiển.
  if (pathname.startsWith("/admin") || pathname.startsWith("/card/")) return null;
  const light = theme === "light";

  return (
    <aside className="site-rail" aria-label={isVi ? "Bảng điều khiển" : "Control panel"}>
      <div className="site-rail__panel">
        {/* Sóng neon: hai dải sóng sáng chạy dọc thân thanh + viền neon chạy vòng quanh. */}
        <span className="site-rail__wave" aria-hidden="true">
          <svg viewBox="0 0 62 800" preserveAspectRatio="xMinYMin slice" focusable="false">
            <defs>
              <linearGradient id="site-rail-neon" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#67e8f9" />
                <stop offset="0.5" stopColor="#3b82f6" />
                <stop offset="1" stopColor="#67e8f9" />
              </linearGradient>
            </defs>
            <path d="M31 -50 Q44 -25 31 0 T31 50 T31 100 T31 150 T31 200 T31 250 T31 300 T31 350 T31 400 T31 450 T31 500 T31 550 T31 600 T31 650 T31 700 T31 750 T31 800 T31 850 T31 900" />
            <path d="M31 -25 Q39 0 31 25 T31 75 T31 125 T31 175 T31 225 T31 275 T31 325 T31 375 T31 425 T31 475 T31 525 T31 575 T31 625 T31 675 T31 725 T31 775 T31 825 T31 875 T31 925" />
          </svg>
        </span>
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
