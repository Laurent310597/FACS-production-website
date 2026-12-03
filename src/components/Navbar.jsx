import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, NavLink, useLocation } from "react-router-dom";
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from "framer-motion";
import { ArrowRight, ChevronDown, House, Menu, Moon, Search, Sun, X } from "lucide-react";
import { useLanguage } from "./LanguageContext";
import { getServiceContent, serviceGroups, services } from "../data/services";
import { industries } from "../data/industries";
import SiteSearch from "./site/SiteSearch";
import { setSiteTheme, useSiteTheme } from "./site/siteTheme";
import { siteNavItems, siteResourceItems } from "./site/siteLinks";
import { prefersReducedMotion, slideEdges } from "./site/liquidSlide";

// Tab điều hướng trong thanh kính: vệt sáng (.hdr-spot) trượt tới tab đang chọn hoặc đang rê chuột.
const linkBase = "hdr-link";
const serviceBySlug = Object.fromEntries(services.map((service) => [service.slug, service]));
const dropdownClass = "site-scroll pointer-events-none absolute left-1/2 top-full z-50 mt-4 max-h-[calc(100vh-7rem)] -translate-x-1/2 translate-y-2 overflow-y-auto rounded-3xl border border-cyan-200/15 bg-[#0d1726]/96 p-3 opacity-0 invisible shadow-[0_26px_90px_rgba(0,0,0,0.48)] backdrop-blur-2xl transition-all duration-300 group-hover:visible group-hover:pointer-events-auto group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:visible group-focus-within:pointer-events-auto group-focus-within:translate-y-0 group-focus-within:opacity-100";

function LogoWordmark({ compact = false }) {
  return (
    <span className={`relative z-10 select-none font-serif font-black leading-none tracking-[-0.04em] text-white drop-shadow-[0_0_28px_rgba(34,211,238,0.22)] transition-all duration-500 group-hover:scale-[1.03] ${compact ? "text-[26px]" : "text-[28px] lg:text-[30px]"}`}>
      <span className="inline-flex items-center gap-2.5">
        <img src="/facs-mark.png" alt="" aria-hidden="true" width="63" height="64" className={`facs-mark w-auto ${compact ? "h-[26px]" : "h-[30px] lg:h-[32px]"}`} />
        <span>FACS<span className="text-facs-logo">.</span></span>
      </span>
    </span>
  );
}

export default function Navbar() {
  const { language, setLanguage } = useLanguage();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const isVi = language === "vi";

  const navItems = siteNavItems(isVi);
  const [searchOpen, setSearchOpen] = useState(false);
  const theme = useSiteTheme();
  const themeLabel = theme === "light" ? (isVi ? "Chuyển sang chế độ tối" : "Switch to dark mode") : (isVi ? "Chuyển sang chế độ sáng" : "Switch to light mode");
  const toggleTheme = () => setSiteTheme(theme === "light" ? "dark" : "light");
  const [openSection, setOpenSection] = useState(null);

  // Ctrl/⌘ + K mở ô Tìm nhanh.
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    const onOpen = () => setSearchOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("facs:open-search", onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("facs:open-search", onOpen);
    };
  }, []);

  // Khoá cuộn trang khi menu điện thoại đang mở; phím Esc để đóng.
  useEffect(() => {
    if (!mobileOpen) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => e.key === "Escape" && setMobileOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [mobileOpen]);


  const isActive = (to) => location.pathname === to || (to !== "/" && location.pathname.startsWith(`${to}/`));

  // Vệt sáng: hai mép trượt bằng lò xo (giãn khi chạy, co lại khi dừng), rời chuột thì về tab hiện tại.
  const navRef = useRef(null);
  const spotL = useMotionValue(0);
  const spotR = useMotionValue(0);
  const spotW = useTransform([spotL, spotR], ([l, r]) => Math.max(40, r - l));
  const spotOn = useMotionValue(0);
  // "Rót sáng": mỗi lần tới tab mới, dải sáng đổ từ mép trên xuống (giãn theo chiều dọc) rồi ổn định.
  const spotPour = useMotionValue(1);
  const lastSpot = useRef(null);
  const moveSpot = useCallback((el) => {
    const nav = navRef.current;
    if (!nav) return;
    const fade = (v) => (prefersReducedMotion() ? spotOn.set(v) : animate(spotOn, v, { duration: 0.35, ease: [0.22, 1, 0.36, 1] }));
    if (!el) {
      fade(0);
      return;
    }
    const n = nav.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    // Lần đầu hiện (đang tắt) → đặt ngay tại tab rồi mới hiện dần, không trượt từ mép trái.
    const instant = spotOn.get() < 0.05;
    slideEdges(spotL, spotR, r.left - n.left, r.right - n.left, { instant });
    if (lastSpot.current !== el && !prefersReducedMotion()) {
      spotPour.jump(instant ? 0 : 0.3);
      animate(spotPour, 1, { type: "spring", stiffness: 170, damping: 22, mass: 0.9 });
    }
    lastSpot.current = el;
    fade(1);
  }, [spotL, spotR, spotOn, spotPour]);
  const resetSpot = useCallback(() => moveSpot(navRef.current?.querySelector('[data-active="true"]') || null), [moveSpot]);
  useEffect(() => {
    resetSpot();
    document.fonts?.ready?.then(resetSpot);
    window.addEventListener("resize", resetSpot);
    return () => window.removeEventListener("resize", resetSpot);
  }, [resetSpot, location.pathname, language]);
  // Tab "Tiện ích" sáng cả khi đang ở các trang tiện ích của nó (vd. Lịch pháp lý).
  const resourcePaths = siteResourceItems(isVi).map(([to]) => to);
  const tabActive = (to) => isActive(to) || (to === "/tools" && resourcePaths.some(isActive));
  const spotProps = (to) => ({
    "data-active": tabActive(to) ? "true" : "false",
    onMouseEnter: (e) => moveSpot(e.currentTarget),
    onFocus: (e) => moveSpot(e.currentTarget),
  });

  const renderDropdownItem = ({ to, title, desc, Icon }) => (
    <Link
      key={to}
      to={to}
      className="group/item flex items-start gap-3 rounded-2xl px-4 py-3 text-sm font-semibold text-slate-300 transition-all duration-300 hover:bg-cyan-400/10 hover:text-white"
    >
      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-cyan-400/10 text-cyan-300 transition-all duration-300 group-hover/item:bg-cyan-300/20 group-hover/item:scale-105">
        <Icon size={18} />
      </span>
      <span className="min-w-0">
        <span className="block leading-snug">{title}</span>
        {desc && <span className="mt-1 block line-clamp-2 text-xs font-normal leading-relaxed text-slate-500 group-hover/item:text-slate-400">{desc}</span>}
      </span>
    </Link>
  );

  return (
    <motion.header
      initial={{ y: -40, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.65, ease: "easeOut" }}
      className="site-header sticky top-0 z-50"
    >
      <div className="container mx-auto px-3 sm:px-5 lg:px-8">
        <div className="hdr-bar flex items-center justify-between gap-4">
          <Link to="/" className="group relative flex items-center rounded-2xl py-2 pr-3" onClick={() => setMobileOpen(false)}>
            <span className="absolute -inset-4 rounded-full bg-cyan-300/18 opacity-80 blur-2xl transition-all duration-500 group-hover:bg-cyan-300/28" />
            <LogoWordmark />
          </Link>
          <div className="hdr-navwrap hidden min-w-0 flex-1 justify-center lg:flex">
          <nav ref={navRef} className="hdr-nav" onMouseLeave={resetSpot} onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && resetSpot()}>
            <motion.span className="hdr-spot" aria-hidden="true" style={{ x: spotL, width: spotW, opacity: spotOn, scaleY: spotPour, originY: 0 }} />
            {navItems.map(([to, label, type]) => {
              if (type === "services") {
                // Menu dịch vụ dạng 3 cột theo nhóm; neo theo cả thanh điều hướng (không theo tab) để đủ chỗ.
                return (
                  <div key={to} className="group">
                    <NavLink to={to} className={linkBase} {...spotProps(to)}>
                      {label}<ChevronDown size={15} className="opacity-70" />
                    </NavLink>
                    <div className={`${dropdownClass} hdr-mega w-[min(900px,calc(100vw-2.5rem))]`}>
                      <div className="absolute -top-4 left-0 right-0 h-4" />
                      <div className="hdr-mega__grid">
                        {serviceGroups.map((group) => (
                          <div key={group.key} className="hdr-mega__col">
                            <div className="hdr-mega__title">{isVi ? group.titleVi : group.title}</div>
                            {group.slugs.map((slug) => {
                              const service = serviceBySlug[slug];
                              const content = getServiceContent(service, isVi);
                              return renderDropdownItem({ to: `/services/${slug}`, title: content.title, desc: content.desc, Icon: service.icon });
                            })}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              }

              if (type === "industries") {
                return (
                  <div key={to} className="group relative">
                    <NavLink to={to} className={linkBase} {...spotProps(to)}>
                      {label}<ChevronDown size={15} className="opacity-70" />
                    </NavLink>
                    <div className={`${dropdownClass} w-[420px]`}>
                      <div className="absolute -top-4 left-0 right-0 h-4" />
                      <div className="px-4 pb-2 pt-1 text-xs font-bold uppercase tracking-[0.18em] text-cyan-300/80">{isVi ? "8 lĩnh vực chuyên sâu" : "8 Industry Focuses"}</div>
                      {industries.map((industry) => renderDropdownItem({
                        to: `/industries/${industry.slug}`,
                        title: isVi ? industry.titleVi : industry.title,
                        desc: isVi ? industry.descVi : industry.desc,
                        Icon: industry.icon,
                      }))}
                    </div>
                  </div>
                );
              }

              if (type === "resources") {
                return (
                  <div key={to} className="group relative">
                    <NavLink to={to} className={linkBase} {...spotProps(to)}>
                      {label}<ChevronDown size={15} className="opacity-70" />
                    </NavLink>
                    <div className={`${dropdownClass} w-[min(660px,calc(100vw-2.5rem))]`}>
                      <div className="absolute -top-4 left-0 right-0 h-4" />
                      <div className="px-4 pb-2 pt-1 text-xs font-bold uppercase tracking-[0.18em] text-cyan-300/80">
                        {isVi ? "Tiện ích tuân thủ" : "Compliance resources"}
                      </div>
                      <div className="grid grid-cols-2 gap-x-1">
                        {siteResourceItems(isVi).map(([itemTo, title, desc, Icon]) => renderDropdownItem({ to: itemTo, title, desc, Icon }))}
                      </div>
                    </div>
                  </div>
                );
              }

              return (
                <NavLink key={to} to={to} end={to === "/"} className={to === "/" ? `${linkBase} hdr-link--home` : linkBase} aria-label={to === "/" ? label : undefined} {...spotProps(to)}>
                  {to === "/" ? (
                    <>
                      {/* Màn hẹp hơn 1440px: chỉ hiện biểu tượng ngôi nhà để menu không chạm logo / cụm công cụ. */}
                      <House size={16} strokeWidth={2.1} className="hdr-home-icon" aria-hidden="true" />
                      <span className="hdr-home-label">{label}</span>
                    </>
                  ) : (
                    label
                  )}
                </NavLink>
              );
            })}
          </nav>
          </div>

          {/* Cụm điều khiển: tiện ích (tìm kiếm, giao diện, ngôn ngữ) cùng kích thước 44px → vạch ngăn → nút liên hệ chính ở cuối. */}
          <div className="hdr-tools hidden shrink-0 items-center gap-2 lg:flex">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="hdr-tool site-ripple group"
              aria-label={isVi ? "Tìm kiếm" : "Search"}
              title={isVi ? "Tìm kiếm" : "Search"}
            >
              <Search size={18} className="transition-transform duration-300 group-hover:scale-110" />
            </button>
            <button type="button" onClick={toggleTheme} className="hdr-tool hdr-tool--theme site-ripple" aria-label={themeLabel} title={themeLabel}>
              {theme === "light" ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <div className="hdr-lang" role="group" aria-label={isVi ? "Ngôn ngữ" : "Language"}>
              <button type="button" onClick={() => setLanguage("en")} aria-pressed={language === "en"} className={language === "en" ? "is-on" : ""}>EN</button>
              <button type="button" onClick={() => setLanguage("vi")} aria-pressed={language === "vi"} className={language === "vi" ? "is-on" : ""}>VI</button>
            </div>
            <span className="hdr-sep" aria-hidden="true" />
            <Link to="/contact" className="site-cta hdr-cta">
              {isVi ? "Kết nối cùng FACS" : "Let's Connect"}
              <ArrowRight size={16} className="hdr-cta__icon" />
            </Link>
          </div>

          <div className="flex items-center gap-2 lg:hidden">
          <button type="button" onClick={() => setSearchOpen(true)} className="hdr-tool" aria-label={isVi ? "Tìm kiếm" : "Search"}>
            <Search size={19} />
          </button>
          <button type="button" onClick={toggleTheme} className="hdr-tool" aria-label={themeLabel}>
            {theme === "light" ? <Sun size={19} /> : <Moon size={19} />}
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((current) => !current)}
            className="hdr-tool relative z-20"
            aria-label={mobileOpen ? (isVi ? "Đóng menu" : "Close navigation") : (isVi ? "Mở menu" : "Open navigation")}
          >
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
          </div>
        </div>

      </div>
      <SiteSearch open={searchOpen} onClose={() => setSearchOpen(false)} />
      {createPortal(
        <AnimatePresence>
          {mobileOpen && (
            <motion.div className="fixed inset-0 z-[150] lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <button type="button" className="absolute inset-0 bg-[#030913]/70 backdrop-blur-sm" onClick={() => setMobileOpen(false)} aria-label={isVi ? "Đóng menu" : "Close menu"} />
              <motion.nav
                className="absolute inset-y-0 right-0 flex w-[88vw] max-w-[380px] flex-col border-l border-cyan-200/15 bg-[#0d1726] shadow-[-30px_0_80px_rgba(0,0,0,0.5)]"
                initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }}
                transition={{ type: "spring", stiffness: 360, damping: 38 }}
                aria-label={isVi ? "Menu chính" : "Main menu"}
              >
                <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
                  <Link to="/" onClick={() => setMobileOpen(false)}><LogoWordmark compact /></Link>
                  <button type="button" onClick={() => setMobileOpen(false)} className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 text-slate-300" aria-label={isVi ? "Đóng menu" : "Close menu"}>
                    <X size={20} />
                  </button>
                </div>
                <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3">
                  {navItems.map(([to, label, type], i) => {
                    const children =
                      type === "services" ? serviceGroups.flatMap((g) => [[`#group-${g.key}`, isVi ? g.titleVi : g.title, true], ...g.slugs.map((slug) => [`/services/${slug}`, getServiceContent(serviceBySlug[slug], isVi).title])])
                      : type === "industries" ? industries.map((ind) => [`/industries/${ind.slug}`, isVi ? ind.titleVi : ind.title])
                      : type === "resources" ? siteResourceItems(isVi).map(([itemTo, title]) => [itemTo, title])
                      : null;
                    const expanded = openSection === to;
                    return (
                      <motion.div key={to} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.04 * i + 0.08 }}>
                        <div className="flex items-center">
                          <Link to={to} onClick={() => setMobileOpen(false)} className={`flex-1 rounded-2xl px-4 py-3.5 text-[15px] font-semibold transition ${isActive(to) ? "bg-cyan-400/10 text-white shadow-[inset_3px_0_0_#22D3EE]" : "text-slate-200 hover:bg-white/[0.05]"}`}>
                            {label}
                          </Link>
                          {children && (
                            <button type="button" onClick={() => setOpenSection(expanded ? null : to)} className="ml-1 inline-flex h-11 w-11 items-center justify-center rounded-xl text-slate-400 hover:bg-white/[0.05]" aria-expanded={expanded} aria-label={label}>
                              <ChevronDown size={18} className={`transition-transform ${expanded ? "rotate-180" : ""}`} />
                            </button>
                          )}
                        </div>
                        <AnimatePresence initial={false}>
                          {children && expanded && (
                            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                              <div className="ml-4 grid gap-0.5 border-l border-cyan-200/15 py-1 pl-3">
                                {children.map(([childTo, childLabel, isHeading]) => isHeading ? (
                                  <div key={childTo} className="px-3 pb-1 pt-3 text-xs font-semibold text-cyan-300/80 first:pt-1">{childLabel}</div>
                                ) : (
                                  <Link key={childTo} to={childTo} onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2.5 text-sm text-slate-400 hover:bg-white/[0.05] hover:text-white">{childLabel}</Link>
                                ))}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </motion.div>
                    );
                  })}
                </div>
                <div className="space-y-3 border-t border-white/10 p-4">
                  <Link to="/contact" onClick={() => setMobileOpen(false)} className="site-cta flex items-center justify-center gap-2 rounded-2xl px-5 py-3.5 font-semibold">
                    {isVi ? "Kết nối cùng FACS" : "Let's Connect"} <ArrowRight size={17} />
                  </Link>
                  <div className="grid grid-cols-2 gap-2">
                    <button type="button" onClick={() => setLanguage("en")} className={`rounded-2xl px-4 py-3 text-sm font-bold ${language === "en" ? "bg-cyan-400/18 text-cyan-100" : "bg-white/[0.035] text-slate-300"}`}>EN</button>
                    <button type="button" onClick={() => setLanguage("vi")} className={`rounded-2xl px-4 py-3 text-sm font-bold ${language === "vi" ? "bg-cyan-400/18 text-cyan-100" : "bg-white/[0.035] text-slate-300"}`}>VI</button>
                  </div>
                </div>
              </motion.nav>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </motion.header>
  );
}
