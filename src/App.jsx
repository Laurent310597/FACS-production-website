import { createContext, lazy, Suspense, useCallback, useContext, useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, useLocation, useNavigationType } from "react-router-dom";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";

import HomePage from "./pages/HomePage";
import AboutPage from "./pages/AboutPage";
import ServicesPage from "./pages/ServicesPage";
import ServiceDetailPage from "./pages/ServiceDetailPage";
import IndustriesPage from "./pages/IndustriesPage";
import IndustryDetailPage from "./pages/IndustryDetailPage";
import InsightsPage from "./pages/InsightsPage";
import InsightDetailPage from "./pages/InsightDetailPage";
import LegalCalendarPage from "./pages/LegalCalendarPage";
import ToolsPage from "./pages/ToolsPage";
import ToastProvider from "./components/admin/ui/ToastProvider";
import ConfirmProvider from "./components/admin/ui/ConfirmProvider";
import AdminLoading from "./components/admin/AdminLoading";
import CareersPage from "./pages/CareersPage";
import CareerDetailPage from "./pages/CareerDetailPage";
import ApplicationPage from "./pages/ApplicationPage";
import ContactPage from "./pages/ContactPage";
import LegalPage from "./pages/LegalPage";
import UnsubscribePage from "./pages/UnsubscribePage";
import TeamMemberDetailPage from "./pages/TeamMemberDetailPage";
// Thẻ danh thiếp số tải riêng (kèm thư viện QR) để không làm nặng các trang khác.
const CardPage = lazy(() => import("./pages/CardPage"));
const TaxToolsPage = lazy(() => import("./pages/TaxToolsPage"));
// Toàn bộ CMS nằm trong một gói riêng: khách xem website không phải tải mã quản trị.
const AdminApp = lazy(() => import("./AdminApp"));
import ScrollToTop from "./components/ScrollToTop";
import PageTransition from "./components/PageTransition";
import MouseGlow from "./components/MouseGlow";
import useSiteMotion from "./components/site/useSiteMotion";
import SiteThemeManager from "./components/site/SiteThemeManager";
import SiteRail from "./components/site/SiteRail";
import { initAnalytics, trackPageView } from "./lib/analytics";
import { LanguageProvider, useLanguage } from "./components/LanguageContext";

// Intro trang chủ: phủ kín (nền đặc theo tông Sáng/Tối) → trang chủ phía sau không lộ ra.
// Chỉ hiện khi tải trang đầy đủ tại Trang chủ (lần đầu mở link hoặc refresh / F5).
// Khi intro kết thúc, trang chủ được dựng lại (key mới) để hiệu ứng xuất hiện chạy NGAY lúc intro mờ đi,
// thay vì đã chạy xong ngầm bên dưới.
const IntroContext = createContext(0);

function HomeIntroOverlay({ onDone }) {
  const location = useLocation();
  const { language } = useLanguage();
  // Intro chỉ chạy một lần cho mỗi lần tải trang đầy đủ (mở link, refresh / F5) khi trang đầu tiên là Trang chủ.
  // Chuyển trang bên trong website (bấm tab Trang chủ, logo...) không chạy lại intro.
  const [visible, setVisible] = useState(() => typeof window !== "undefined" && window.location.pathname === "/");

  useEffect(() => {
    if (!visible) return undefined;
    const hideTimer = window.setTimeout(() => {
      setVisible(false);
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      onDone();
    }, 3600);
    return () => window.clearTimeout(hideTimer);
  }, [visible, onDone]);

  return (
    <AnimatePresence>
      {location.pathname === "/" && visible && (
        <motion.div
          key="home-intro-overlay"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.85, ease: "easeInOut" }}
          className="site-intro fixed inset-0 z-[9999] flex items-center justify-center overflow-hidden"
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(34,211,238,0.22),transparent_34%)]" />
          <div className="absolute inset-0 bg-[linear-gradient(135deg,rgba(6,182,212,0.09),transparent_42%,rgba(59,130,246,0.09))]" />
          <motion.div
            initial={{ scale: 0.92, opacity: 0, y: 18, filter: "blur(16px)" }}
            animate={{ scale: 1, opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ duration: 0.9, ease: "easeOut" }}
            className="site-intro__card relative mx-6 flex flex-col items-center gap-5 rounded-[34px] px-8 py-8 text-center md:flex-row md:gap-8 md:px-12"
          >
            <motion.div
              initial={{ rotate: -4, scale: 0.88 }}
              animate={{ rotate: 0, scale: 1 }}
              transition={{ duration: 0.85, ease: "easeOut" }}
              className="site-intro__logo select-none font-serif text-6xl font-black leading-none tracking-[-0.06em] md:text-7xl"
            >
              FACS<span className="text-facs-logo">.</span>
            </motion.div>
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 72, opacity: 1 }}
              transition={{ duration: 0.55, delay: 0.55, ease: "easeOut" }}
              className="site-intro__rule hidden w-px md:block"
            />
            <motion.div
              initial={{ x: -18, opacity: 0, filter: "blur(8px)" }}
              animate={{ x: 0, opacity: 1, filter: "blur(0px)" }}
              transition={{ duration: 0.9, delay: 0.9, ease: "easeOut" }}
              className="site-intro__tag font-[Cambria,Georgia,serif] text-3xl font-bold tracking-[-0.5px] md:text-5xl"
            >
              {language === "vi" ? (
                <>Đối tác <span className="site-intro__accent">tin cậy</span></>
              ) : (
                <>Your Trusted <span className="site-intro__accent">Partner</span></>
              )}
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// Chuyển động chung cho website (thẻ, hiện dần khi cuộn, gợn sóng nút kêu gọi hành động).
function SiteMotion() {
  useSiteMotion();
  return null;
}

// Đo lượt xem trang cho CMS › Thống kê.
function PageViews() {
  const { pathname } = useLocation();
  const navigation = useNavigationType();
  useEffect(() => { initAnalytics(); }, []);
  useEffect(() => { trackPageView(pathname, navigation === "REPLACE"); }, [pathname, navigation]);
  return null;
}

function AnimatedRoutes() {
  const location = useLocation();
  const introRun = useContext(IntroContext);
  // CMS giữ một key chung: chuyển trang trong CMS chỉ thay phần nội dung, không dựng lại khung và không kiểm tra lại quyền.
  const routeKey = /^\/admin(\/|$)/.test(location.pathname) ? "/admin" : location.pathname;

  return (
    <AnimatePresence
      mode="wait"
      initial={false}
      onExitComplete={() => {
        // Trang cũ đã mờ hẳn → đưa về đầu trang ngay (không cuộn mượt), trừ khi có #mục cần tới.
        if (!window.location.hash) window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      }}
    >
      <Routes location={location} key={routeKey}>
        <Route path="/" element={<PageTransition><HomePage key={introRun} /></PageTransition>} />
        <Route path="/about" element={<PageTransition><AboutPage /></PageTransition>} />
        <Route path="/about/team/:slug" element={<PageTransition><TeamMemberDetailPage /></PageTransition>} />
        <Route path="/card/:slug" element={<PageTransition><Suspense fallback={null}><CardPage /></Suspense></PageTransition>} />
        <Route path="/services" element={<PageTransition><ServicesPage /></PageTransition>} />
        <Route path="/services/:slug" element={<PageTransition><ServiceDetailPage /></PageTransition>} />
        <Route path="/industries" element={<PageTransition><IndustriesPage /></PageTransition>} />
        <Route path="/industries/:slug" element={<PageTransition><IndustryDetailPage /></PageTransition>} />
        <Route path="/insights" element={<PageTransition><InsightsPage /></PageTransition>} />
        <Route path="/insights/:slug" element={<PageTransition><InsightDetailPage /></PageTransition>} />
        <Route path="/legal-calendar" element={<PageTransition><LegalCalendarPage /></PageTransition>} />
        <Route path="/tools" element={<PageTransition><ToolsPage /></PageTransition>} />
        <Route path="/tools/tax" element={<PageTransition><Suspense fallback={null}><TaxToolsPage /></Suspense></PageTransition>} />
        <Route path="/tools/:slug" element={<PageTransition><ToolsPage /></PageTransition>} />
        <Route path="/admin/*" element={<Suspense fallback={<AdminLoading />}><AdminApp /></Suspense>} />
        <Route path="/careers" element={<PageTransition><CareersPage /></PageTransition>} />
        <Route path="/careers/apply" element={<PageTransition><ApplicationPage /></PageTransition>} />
        <Route path="/careers/:slug" element={<PageTransition><CareerDetailPage /></PageTransition>} />
        <Route path="/contact" element={<PageTransition><ContactPage /></PageTransition>} />
        <Route path="/privacy" element={<LegalPage type="privacy" />} />
        <Route path="/terms" element={<LegalPage type="terms" />} />
        <Route path="/unsubscribe" element={<UnsubscribePage />} />
      </Routes>
    </AnimatePresence>
  );
}

export default function App() {
  // Tăng mỗi lần intro kết thúc → trang chủ dựng lại để hiệu ứng xuất hiện chạy sau intro.
  const [introRun, setIntroRun] = useState(0);
  const bumpIntro = useCallback(() => setIntroRun((n) => n + 1), []);
  return (
    <BrowserRouter>
      <MotionConfig reducedMotion="user">
      <LanguageProvider>
        <ScrollToTop />
        <MouseGlow />
        <SiteMotion />
        <PageViews />
        <SiteThemeManager />
        <SiteRail />
        <HomeIntroOverlay onDone={bumpIntro} />
        {/* Thông báo dạng toast cho CMS; giữ qua các lần chuyển trang */}
        <IntroContext.Provider value={introRun}>
          <ToastProvider>
            <ConfirmProvider>
              <AnimatedRoutes />
            </ConfirmProvider>
          </ToastProvider>
        </IntroContext.Provider>
      </LanguageProvider>
      </MotionConfig>
    </BrowserRouter>
  );
}
