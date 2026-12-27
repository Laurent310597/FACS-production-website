// Đo lường website FACS.
// Lưu ở Supabase (bảng site_events): lượt xem trang, nguồn truy cập, lượt bấm Gọi/Zalo/Email, gửi biểu mẫu.
// Không lưu IP, không cookie, không định danh lâu dài: chỉ một mã phiên ngẫu nhiên trong sessionStorage (mất khi đóng tab).
// Chỉ đo trên facs.vn (bản preview và máy dev dùng chung cơ sở dữ liệu nên không được ghi).
// Trình duyệt của quản trị viên (đã đăng nhập CMS) tự loại khỏi số liệu.
import { supabase } from "./supabaseClient";

const SKIP_KEY = "facs-no-track";
const SESSION_KEY = "facs-sid";
const ATTR_KEY = "facs-attr";
const LIVE_HOSTS = /^(www\.)?facs\.vn$/;
const OWN_HOSTS = /(^|\.)facs\.vn$/;

const safe = (fn, fallback) => {
  try {
    return fn();
  } catch {
    return fallback;
  }
};

function enabled() {
  if (typeof window === "undefined" || navigator.webdriver || !supabase || !LIVE_HOSTS.test(window.location.hostname)) return false;
  return safe(() => localStorage.getItem(SKIP_KEY) !== "1", true);
}

function sessionId() {
  return safe(() => {
    let id = sessionStorage.getItem(SESSION_KEY);
    if (!id) {
      id = window.crypto?.randomUUID?.() || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
      sessionStorage.setItem(SESSION_KEY, id);
    }
    return id;
  }, "nostorage-session");
}

/** Nguồn truy cập của phiên: lấy một lần ở trang đầu tiên (UTM hoặc trang giới thiệu bên ngoài). */
function attribution() {
  return safe(() => {
    const saved = sessionStorage.getItem(ATTR_KEY);
    if (saved) return JSON.parse(saved);
    const params = new URLSearchParams(window.location.search);
    let referrer = "";
    if (document.referrer) {
      const host = safe(() => new URL(document.referrer).hostname.replace(/^www\./, ""), "");
      if (host && !OWN_HOSTS.test(host)) referrer = host;
    }
    const attr = {
      utm_source: params.get("utm_source") || params.get("src") || "",
      utm_medium: params.get("utm_medium") || "",
      utm_campaign: params.get("utm_campaign") || "",
      referrer,
    };
    sessionStorage.setItem(ATTR_KEY, JSON.stringify(attr));
    return attr;
  }, {});
}

const device = () => {
  const w = window.innerWidth || 1280;
  return w < 768 ? "mobile" : w < 1024 ? "tablet" : "desktop";
};
const language = () => (safe(() => localStorage.getItem("facs-language"), "en") === "vi" ? "vi" : "en");

/** Ghi một sự kiện. Không bao giờ làm gián đoạn trang nếu lỗi. */
export function track(event, { path, label } = {}) {
  if (!enabled()) return;
  const p = path || window.location.pathname;
  if (p.startsWith("/admin")) return;
  const payload = { session_id: sessionId(), event, path: p, label: label || "", lang: language(), device: device(), ...attribution() };
  supabase.rpc("track_site_event", { p: payload }).then(
    () => {},
    () => {},
  );
}

let lastPath = "";
export function trackPageView(path, replaced = false) {
  if (path === lastPath) return;
  // Bài Insights tự đổi sang đường dẫn đúng ngôn ngữ: vẫn là một lượt đọc.
  const sameArticle = replaced && [path, lastPath].every((p) => p.startsWith("/insights/"));
  lastPath = path;
  if (sameArticle) return;
  track("page_view", { path });
}

/** Không tính lượt truy cập của trình duyệt này (gọi khi quản trị viên đăng nhập CMS). */
export function excludeThisBrowser() {
  safe(() => localStorage.setItem(SKIP_KEY, "1"));
}

// Bấm liên kết Gọi / Zalo / Email / mạng xã hội / lưu danh bạ ở bất kỳ đâu trên website.
function classify(href) {
  if (/^tel:/i.test(href)) return "click_call";
  if (/^mailto:/i.test(href)) return "click_email";
  if (/zalo\.me\//i.test(href)) return "click_zalo";
  if (/card-vcf|contact(-en)?\.vcf/i.test(href)) return "card_save_contact";
  if (/facebook\.com|linkedin\.com|instagram\.com/i.test(href)) return "click_social";
  return "";
}

function onClick(e) {
  const a = e.target?.closest?.("a[href]");
  if (!a) return;
  const event = classify(a.getAttribute("href") || "");
  if (!event) return;
  const area = a.closest("[data-track-area]")?.getAttribute("data-track-area");
  track(event, { label: a.getAttribute("data-track-label") || area || "page" });
}

let started = false;
export function initAnalytics() {
  if (started || typeof window === "undefined") return;
  started = true;
  document.addEventListener("click", onClick, { capture: true, passive: true });
}
