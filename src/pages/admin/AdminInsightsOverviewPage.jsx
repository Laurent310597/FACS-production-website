import { CalendarClock, CheckCircle2, CircleAlert, FilePenLine, MailCheck, Users } from "lucide-react";
import { AttentionList, BarList, ChartGrid, MonthColumns, OverviewPage, Panel, ProcessFlow, StatCard, StatGrid, StatusBar } from "../../components/admin/overview/Overview";
import { useOverview } from "../../components/admin/overview/useOverview";
import { getCategoryLabel } from "../../lib/insights";
import { countByLabel, countByMonth, daysSince, fetchAllRows, recentMonths } from "../../lib/overviewMetrics";
import { formatVietnamDateTime, getPublicationState } from "../../lib/publication";
import { supabase } from "../../lib/supabaseClient";

const countAudience = async (status) => {
  const { count, error } = await supabase.from("insight_email_audience").select("id", { count: "exact", head: true }).eq("status", status);
  if (error) throw new Error(error.message);
  return count || 0;
};

async function loadInsights() {
  const [posts, logs, subscribed, unsubscribed] = await Promise.all([
    fetchAllRows(() => supabase.from("posts")
      .select("id,title_vi,title_en,category,status,published_at,updated_at,email_delivery_mode,email_notification_status")
      .order("updated_at", { ascending: false }).order("id")),
    fetchAllRows(() => supabase.from("insight_email_delivery_logs")
      .select("id,delivery_type,status,bcc_count,created_at")
      .eq("delivery_type", "notification").order("created_at", { ascending: false }).order("id")),
    countAudience("subscribed"),
    countAudience("unsubscribed"),
  ]);
  return { posts, logs, subscribed, unsubscribed, now: new Date() };
}

function summarize({ posts, logs, now }) {
  const byState = { published: [], scheduled: [], draft: [] };
  posts.forEach((post) => byState[getPublicationState(post, now)].push(post));
  const withEmail = byState.published.filter((post) => post.email_delivery_mode !== "disabled");
  const emailed = withEmail.filter((post) => post.email_notification_status === "sent");
  const failed = withEmail.filter((post) => post.email_notification_status === "failed");
  const waiting = withEmail.filter((post) => !["sent", "failed", "cancelled"].includes(post.email_notification_status));
  const months = recentMonths(12, now);
  const title = (post) => post.title_vi || post.title_en || "Bài viết chưa có tiêu đề";
  const attention = [
    ...failed.map((post) => ({ id: `failed-${post.id}`, title: title(post), reason: "Email giới thiệu bài viết gửi thất bại", to: `/admin/email?post_id=${post.id}` })),
    ...waiting.map((post) => ({ id: `waiting-${post.id}`, title: title(post), reason: "Đã đăng nhưng chưa gửi email cho khách hàng", to: `/admin/email?post_id=${post.id}` })),
    ...byState.scheduled.map((post) => ({ id: `scheduled-${post.id}`, title: title(post), reason: `Hẹn đăng lúc ${formatVietnamDateTime(post.published_at)}`, to: `/admin/posts/${post.id}/edit` })),
    ...byState.draft.map((post) => ({ id: `draft-${post.id}`, title: title(post), reason: `Bản nháp, cập nhật ${daysSince(post.updated_at, now)} ngày trước`, to: `/admin/posts/${post.id}/edit` })),
  ];
  const countLogs = (status) => logs.filter((log) => log.status === status).length;
  return {
    byState, emailed, waiting, failed, attention,
    byCategory: countByLabel(posts, (post) => getCategoryLabel(post.category, "vi")),
    postsByMonth: countByMonth(byState.published, "published_at", months),
    emailResults: { sent: countLogs("sent"), processing: countLogs("processing"), failed: countLogs("failed") + countLogs("skipped") },
    recipients: logs.filter((log) => log.status === "sent").reduce((sum, log) => sum + (log.bcc_count || 0), 0),
  };
}

function Content({ data }) {
  const m = summarize(data);
  return (
    <>
      <StatGrid>
        <StatCard icon={CheckCircle2} label="Bài đang hiển thị" value={m.byState.published.length} note={`${data.posts.length} bài trong CMS`} tone="emerald" />
        <StatCard icon={CalendarClock} label="Hẹn giờ và bản nháp" value={m.byState.scheduled.length + m.byState.draft.length} note={`${m.byState.scheduled.length} hẹn giờ, ${m.byState.draft.length} bản nháp`} tone="amber" />
        <StatCard icon={Users} label="Khách đang nhận email" value={data.subscribed} note={`${data.unsubscribed} khách đã huỷ nhận`} />
        <StatCard icon={MailCheck} label="Lượt khách nhận email" value={m.recipients} note={`Cộng dồn từ ${m.emailResults.sent} lần gửi thành công`} tone="emerald" />
      </StatGrid>
      <ChartGrid>
        <Panel title="Trạng thái bài viết" link={{ to: "/admin/posts", label: "Mở danh sách" }}>
          <StatusBar unit="bài" items={[
            { label: "Đã xuất bản", value: m.byState.published.length, color: "var(--viz-1)", icon: CheckCircle2 },
            { label: "Đã lên lịch", value: m.byState.scheduled.length, color: "var(--viz-2)", icon: CalendarClock },
            { label: "Bản nháp", value: m.byState.draft.length, color: "var(--viz-3)", icon: FilePenLine },
          ]} />
        </Panel>
        <Panel title="Kết quả gửi email" description="Các lần gửi cho khách hàng, không tính email thử" link={{ to: "/admin/email", label: "Mở Email Insights" }}>
          <StatusBar unit="lần gửi" empty="Chưa có lần gửi email nào." items={[
            { label: "Thành công", value: m.emailResults.sent, color: "var(--viz-good)", icon: CheckCircle2 },
            { label: "Đang xử lý", value: m.emailResults.processing, color: "var(--viz-warn)", icon: CalendarClock },
            { label: "Thất bại hoặc bỏ qua", value: m.emailResults.failed, color: "var(--viz-bad)", icon: CircleAlert },
          ]} />
        </Panel>
        <Panel title="Bài đăng theo tháng" description="12 tháng gần nhất"><MonthColumns months={m.postsByMonth} unit="bài" empty="Chưa có bài đăng trong 12 tháng gần nhất." /></Panel>
        <Panel title="Bài viết theo chuyên mục" description="Tất cả bài trong CMS"><BarList items={m.byCategory} unit="bài" /></Panel>
      </ChartGrid>
      <ProcessFlow steps={[
        { label: "Soạn nháp", value: m.byState.draft.length, note: "Bài đang viết, chưa hẹn đăng", to: "/admin/posts" },
        { label: "Hẹn giờ đăng", value: m.byState.scheduled.length, note: "Tự lên website đúng giờ", to: "/admin/posts" },
        { label: "Đã đăng", value: m.byState.published.length, note: "Đang hiển thị trên Insights", to: "/admin/posts" },
        { label: "Chờ gửi email", value: m.waiting.length, note: "Xem trước, gửi thử, xác nhận", to: "/admin/email" },
        { label: "Đã gửi khách hàng", value: m.emailed.length, note: "Bài đã gửi email giới thiệu", to: "/admin/email" },
      ]} />
      <AttentionList items={m.attention} clear="Không có bài viết hoặc email nào đang chờ." />
    </>
  );
}

export default function AdminInsightsOverviewPage() {
  const state = useOverview(loadInsights);
  return (
    <OverviewPage eyebrow="Insights" title="Tổng quan Insights" description="Toàn cảnh bài viết và email gửi khách hàng, trước khi vào từng danh sách." action={{ to: "/admin/posts", label: "Danh sách bài viết" }} state={state}>
      {state.data && <Content data={state.data} />}
    </OverviewPage>
  );
}
