import {
  BarChart3,
  Briefcase,
  CalendarRange,
  ChartNoAxesCombined,
  FilePlus2,
  Inbox,
  LayoutDashboard,
  Mail,
  MailCheck,
  MessagesSquare,
  Newspaper,
  Radar,
  Scale,
  Trash2,
  UserRoundSearch,
  Users,
  Workflow,
} from "lucide-react";

// Một nguồn duy nhất cho menu quản trị: thanh bên (mở rộng / thu gọn) và menu vòng xoay đều đọc từ đây.
export const ADMIN_NAV = [
  {
    id: "insights",
    label: "Insights",
    icon: Newspaper,
    items: [
      { to: "/admin/insights", label: "Tổng quan", icon: BarChart3 },
      { to: "/admin/posts", label: "Danh sách bài viết", icon: LayoutDashboard },
      { to: "/admin/posts/new", label: "Viết bài mới", icon: Newspaper },
      { to: "/admin/email", label: "Email Insights", icon: Mail },
      { to: "/admin/posts/trash", label: "Thùng rác", icon: Trash2 },
    ],
  },
  {
    id: "careers",
    label: "Careers",
    icon: Briefcase,
    items: [
      { to: "/admin/careers", label: "Tổng quan", icon: BarChart3 },
      { to: "/admin/jobs", label: "Danh sách tuyển dụng", icon: Briefcase },
      { to: "/admin/jobs/new", label: "Tạo JD mới", icon: FilePlus2 },
      { to: "/admin/applications", label: "Hồ sơ ứng tuyển", icon: UserRoundSearch },
    ],
  },
  {
    id: "contact",
    label: "Contact",
    icon: Inbox,
    items: [
      { to: "/admin/contact", label: "Tổng quan", icon: BarChart3 },
      { to: "/admin/inquiries", label: "Yêu cầu liên hệ", icon: MessagesSquare },
    ],
  },
  {
    id: "legal",
    label: "Legal Calendar",
    icon: Scale,
    items: [
      { to: "/admin/legal-dashboard", label: "Tổng quan", icon: BarChart3 },
      { to: "/admin/legal-calendar", label: "Mốc pháp lý", icon: CalendarRange },
      { to: "/admin/legal-email", label: "Email lịch tháng", icon: MailCheck },
      { to: "/admin/legal-sources", label: "Nguồn & cập nhật", icon: Radar },
    ],
  },
  {
    id: "analytics",
    label: "Thống kê",
    icon: ChartNoAxesCombined,
    items: [{ to: "/admin/analytics", label: "Lượt truy cập", icon: BarChart3 }],
  },
  {
    id: "automation",
    label: "Automation & Data",
    icon: Workflow,
    items: [
      { to: "/admin/automation", label: "Tổng quan", icon: BarChart3 },
      { to: "/admin/audience", label: "Danh sách khách nhận email", icon: Users },
      { to: "/admin/form-email", label: "Mẫu email", icon: MailCheck },
    ],
  },
];

/** Mục đang mở: khớp đúng đường dẫn; nếu không có thì khớp đường dẫn con dài nhất (vd. /admin/posts/123/edit → Danh sách bài viết). */
export function activeItemPath(pathname) {
  const paths = ADMIN_NAV.flatMap((g) => g.items.filter((i) => i.to).map((i) => i.to));
  if (paths.includes(pathname)) return pathname;
  return paths.filter((p) => pathname.startsWith(`${p}/`)).sort((a, b) => b.length - a.length)[0] || null;
}

export function activeGroupId(pathname) {
  const path = activeItemPath(pathname);
  return ADMIN_NAV.find((g) => g.items.some((i) => i.to === path))?.id || null;
}

const MODE_KEY = "facs-admin-nav-mode";
const GROUPS_KEY = "facs-admin-nav-open-groups";
export const NAV_MODES = ["expanded", "collapsed", "wheel"];

export function loadNavMode() {
  try {
    const value = localStorage.getItem(MODE_KEY);
    return NAV_MODES.includes(value) ? value : "expanded";
  } catch {
    return "expanded";
  }
}

export function saveNavMode(mode) {
  try {
    localStorage.setItem(MODE_KEY, mode);
  } catch {
    // Trình duyệt chặn lưu trữ: chỉ không nhớ lựa chọn.
  }
}

/**
 * Nhóm đang mở trên thanh bên. Mỗi lần mở CMS (phiên mới) mọi nhóm đều thu gọn; trong cùng phiên thì giữ nguyên
 * nhóm đã mở khi tải lại trang. Lưu ở sessionStorage, không lưu lâu dài.
 */
export function loadOpenGroups() {
  try {
    const value = JSON.parse(sessionStorage.getItem(GROUPS_KEY) || "[]");
    return Array.isArray(value) ? value.filter((v) => typeof v === "string") : [];
  } catch {
    return [];
  }
}

export function saveOpenGroups(ids) {
  try {
    sessionStorage.setItem(GROUPS_KEY, JSON.stringify(ids));
  } catch {
    // Bỏ qua.
  }
}

// Các trang công khai mở nhanh từ menu "Xem website" và bảng lệnh Ctrl+K.
export const PUBLIC_SITE_LINKS = [
  { href: "/", label: "Trang chủ" },
  { href: "/insights", label: "Insights" },
  { href: "/careers", label: "Careers" },
  { href: "/legal-calendar", label: "Legal Calendar" },
  { href: "/contact", label: "Liên hệ" },
];

/** Nhóm và mục đang mở, dùng cho breadcrumb trên header. */
export function activeTrail(pathname) {
  const path = activeItemPath(pathname);
  const group = ADMIN_NAV.find((g) => g.items.some((i) => i.to === path));
  const item = group?.items.find((i) => i.to === path);
  return { group, item, isSubPage: Boolean(path && pathname !== path) };
}

/** Bỏ dấu tiếng Việt để tìm kiếm không phân biệt dấu. */
export function foldVi(text = "") {
  return text.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();
}
