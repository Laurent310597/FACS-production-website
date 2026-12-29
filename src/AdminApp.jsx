import { Navigate, Route, Routes } from "react-router-dom";

import AdminLayout from "./components/admin/AdminLayout";
import ProtectedAdminRoute from "./components/admin/ProtectedAdminRoute";
import AdminLoginPage from "./pages/admin/AdminLoginPage";
import AdminInsightsOverviewPage from "./pages/admin/AdminInsightsOverviewPage";
import AdminCareersOverviewPage from "./pages/admin/AdminCareersOverviewPage";
import AdminContactOverviewPage from "./pages/admin/AdminContactOverviewPage";
import AdminAutomationOverviewPage from "./pages/admin/AdminAutomationOverviewPage";
import AdminAnalyticsPage from "./pages/admin/AdminAnalyticsPage";
import AdminPostsPage from "./pages/admin/AdminPostsPage";
import AdminPostsTrashPage from "./pages/admin/AdminPostsTrashPage";
import AdminPostEditorPage from "./pages/admin/AdminPostEditorPage";
import AdminJobsPage from "./pages/admin/AdminJobsPage";
import AdminJobEditorPage from "./pages/admin/AdminJobEditorPage";
import AdminApplicationsPage from "./pages/admin/AdminApplicationsPage";
import AdminInquiriesPage from "./pages/admin/AdminInquiriesPage";
import AdminFormEmailPage from "./pages/admin/AdminFormEmailPage";
import AdminAudiencePage from "./pages/admin/AdminAudiencePage";
import AdminEmailPage from "./pages/admin/AdminEmailPage";
import AdminLegalCalendarPage from "./pages/admin/AdminLegalCalendarPage";
import AdminLegalDashboardPage from "./pages/admin/AdminLegalDashboardPage";
import AdminLegalCalendarEditorPage from "./pages/admin/AdminLegalCalendarEditorPage";
import AdminLegalSourcesPage from "./pages/admin/AdminLegalSourcesPage";
import AdminLegalEmailPage from "./pages/admin/AdminLegalEmailPage";

/** Các trang quản trị (/admin/*). Mọi trang sau đăng nhập dùng chung một khung và một lần kiểm tra quyền. */
export default function AdminApp() {
  return (
    <Routes>
      <Route path="login" element={<AdminLoginPage />} />
      <Route element={<ProtectedAdminRoute><AdminLayout /></ProtectedAdminRoute>}>
        <Route path="insights" element={<AdminInsightsOverviewPage />} />
        <Route path="careers" element={<AdminCareersOverviewPage />} />
        <Route path="contact" element={<AdminContactOverviewPage />} />
        <Route path="automation" element={<AdminAutomationOverviewPage />} />
        <Route path="analytics" element={<AdminAnalyticsPage />} />
        <Route path="posts" element={<AdminPostsPage />} />
        <Route path="posts/trash" element={<AdminPostsTrashPage />} />
        <Route path="posts/new" element={<AdminPostEditorPage />} />
        <Route path="posts/:id/edit" element={<AdminPostEditorPage />} />
        <Route path="jobs" element={<AdminJobsPage />} />
        <Route path="jobs/new" element={<AdminJobEditorPage />} />
        <Route path="jobs/:id/edit" element={<AdminJobEditorPage />} />
        <Route path="applications" element={<AdminApplicationsPage />} />
        <Route path="inquiries" element={<AdminInquiriesPage />} />
        <Route path="form-email" element={<AdminFormEmailPage />} />
        <Route path="audience" element={<AdminAudiencePage />} />
        <Route path="email" element={<AdminEmailPage />} />
        <Route path="legal-dashboard" element={<AdminLegalDashboardPage />} />
        <Route path="legal-calendar" element={<AdminLegalCalendarPage />} />
        <Route path="legal-calendar/new" element={<AdminLegalCalendarEditorPage />} />
        <Route path="legal-calendar/:id/edit" element={<AdminLegalCalendarEditorPage />} />
        <Route path="legal-email" element={<AdminLegalEmailPage />} />
        <Route path="legal-sources" element={<AdminLegalSourcesPage />} />
      </Route>
      {/* /admin và các đường dẫn cũ đã bỏ (Hub, Sales, Finance) đưa về Tổng quan Insights */}
      <Route path="*" element={<Navigate to="/admin/insights" replace />} />
    </Routes>
  );
}
