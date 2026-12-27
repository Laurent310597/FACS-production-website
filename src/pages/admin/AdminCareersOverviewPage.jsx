import { Briefcase, CheckCircle2, CircleAlert, Clock3, FilePenLine, UserRoundCheck, UserRoundSearch, CalendarClock } from "lucide-react";
import { AttentionList, BarList, ChartGrid, MonthColumns, OverviewPage, Panel, ProcessFlow, StatCard, StatGrid, StatusBar } from "../../components/admin/overview/Overview";
import { useOverview } from "../../components/admin/overview/useOverview";
import { countByLabel, countByMonth, daysSince, fetchAllRows, recentMonths, vietnamDay } from "../../lib/overviewMetrics";
import { getPublicationState } from "../../lib/publication";
import { applicationStatuses, formEmailResults, hasFailedEmail } from "../../lib/submissionStatus";
import { supabase } from "../../lib/supabaseClient";

async function loadCareers() {
  const [jobs, applications] = await Promise.all([
    fetchAllRows(() => supabase.from("job_posts").select("id,title_vi,title_en,status,published_at,updated_at,application_deadline").order("updated_at", { ascending: false }).order("id")),
    fetchAllRows(() => supabase.from("career_applications").select("id,full_name,position,status,internal_email_status,receipt_email_status,submitted_at").order("submitted_at", { ascending: false }).order("id")),
  ]);
  return { jobs, applications, now: new Date() };
}

function summarize({ jobs, applications, now }) {
  const today = vietnamDay(now);
  const byState = { published: [], scheduled: [], draft: [] };
  jobs.forEach((job) => byState[getPublicationState(job, now)].push(job));
  const expired = byState.published.filter((job) => job.application_deadline && job.application_deadline < today);
  const count = (...statuses) => applications.filter((row) => statuses.includes(row.status)).length;
  const fresh = applications.filter((row) => row.status === "new");
  const jobTitle = (job) => job.title_vi || job.title_en || "Vị trí chưa có tiêu đề";
  const person = (row) => `${row.full_name} · ${row.position || "Ứng tuyển chung"}`;
  return {
    byState, expired, count, fresh,
    email: formEmailResults(applications),
    byStatus: Object.entries(applicationStatuses).map(([value, label]) => ({ label, value: count(value) })),
    byPosition: countByLabel(applications, (row) => row.position || "Ứng tuyển chung"),
    byMonth: countByMonth(applications, "submitted_at", recentMonths(12, now)),
    attention: [
      ...applications.filter(hasFailedEmail).map((row) => ({ id: `mail-${row.id}`, title: person(row), reason: "Email tự động của hồ sơ này gửi thất bại, cần gửi lại", to: "/admin/applications" })),
      ...fresh.filter((row) => !hasFailedEmail(row)).map((row) => ({ id: `new-${row.id}`, title: person(row), reason: `Hồ sơ mới, đã chờ ${daysSince(row.submitted_at, now)} ngày`, to: "/admin/applications" })),
      ...expired.map((job) => ({ id: `job-${job.id}`, title: jobTitle(job), reason: "JD đã quá hạn nộp nhưng vẫn hiển thị trên website", to: `/admin/jobs/${job.id}/edit` })),
      ...byState.draft.map((job) => ({ id: `draft-${job.id}`, title: jobTitle(job), reason: "JD còn là bản nháp", to: `/admin/jobs/${job.id}/edit` })),
    ],
  };
}

function Content({ data }) {
  const m = summarize(data);
  return (
    <>
      <StatGrid>
        <StatCard icon={Briefcase} label="Vị trí đang tuyển" value={m.byState.published.length} note={`${data.jobs.length} JD trong CMS`} tone="emerald" />
        <StatCard icon={UserRoundSearch} label="Hồ sơ mới chưa xem" value={m.fresh.length} note={`${data.applications.length} hồ sơ đã nhận`} tone="amber" />
        <StatCard icon={Clock3} label="Hồ sơ đang xử lý" value={m.count("reviewing", "contacted", "interview")} note="Đang xem xét, đã liên hệ, phỏng vấn" />
        <StatCard icon={UserRoundCheck} label="Đã tuyển" value={m.count("hired")} note={`${m.count("rejected", "closed")} hồ sơ không phù hợp hoặc đã đóng`} tone="emerald" />
      </StatGrid>
      <ChartGrid>
        <Panel title="Hồ sơ theo trạng thái" description="Xếp theo thứ tự xử lý" link={{ to: "/admin/applications", label: "Mở hồ sơ" }}><BarList items={m.byStatus} unit="hồ sơ" empty="Chưa nhận hồ sơ nào." /></Panel>
        <Panel title="Hồ sơ nhận theo tháng" description="12 tháng gần nhất"><MonthColumns months={m.byMonth} unit="hồ sơ" empty="Chưa có hồ sơ trong 12 tháng gần nhất." /></Panel>
        <Panel title="Trạng thái JD" link={{ to: "/admin/jobs", label: "Mở danh sách" }}>
          <StatusBar unit="JD" empty="Chưa có JD nào." items={[
            { label: "Đang tuyển", value: m.byState.published.length, color: "var(--viz-1)", icon: CheckCircle2 },
            { label: "Đã lên lịch", value: m.byState.scheduled.length, color: "var(--viz-2)", icon: CalendarClock },
            { label: "Bản nháp", value: m.byState.draft.length, color: "var(--viz-3)", icon: FilePenLine },
          ]} />
        </Panel>
        <Panel title="Email tự động của hồ sơ" description="Mỗi hồ sơ có một email báo nội bộ và một email xác nhận" link={{ to: "/admin/form-email", label: "Mở mẫu email" }}>
          <StatusBar unit="email" empty="Chưa có email nào." items={[
            { label: "Đã gửi", value: m.email.sent, color: "var(--viz-good)", icon: CheckCircle2 },
            { label: "Đang chờ", value: m.email.waiting, color: "var(--viz-warn)", icon: Clock3 },
            { label: "Thất bại", value: m.email.failed, color: "var(--viz-bad)", icon: CircleAlert },
          ]} />
        </Panel>
      </ChartGrid>
      <Panel title="Hồ sơ theo vị trí"><BarList items={m.byPosition} unit="hồ sơ" empty="Chưa nhận hồ sơ nào." /></Panel>
      <ProcessFlow steps={[
        { label: "Soạn JD", value: m.byState.draft.length + m.byState.scheduled.length, note: "Bản nháp và JD hẹn giờ", to: "/admin/jobs" },
        { label: "Đang tuyển", value: m.byState.published.length, note: "Hiển thị trên trang Careers", to: "/admin/jobs" },
        { label: "Hồ sơ mới", value: m.fresh.length, note: "Website tự gửi email xác nhận", to: "/admin/applications" },
        { label: "Xem xét và phỏng vấn", value: m.count("reviewing", "contacted", "interview"), note: "HR cập nhật trạng thái từng hồ sơ", to: "/admin/applications" },
        { label: "Có kết quả", value: m.count("hired", "rejected", "closed"), note: "Đã tuyển, không phù hợp hoặc đã đóng", to: "/admin/applications" },
      ]} />
      <AttentionList items={m.attention} clear="Không có hồ sơ hoặc JD nào đang chờ." />
    </>
  );
}

export default function AdminCareersOverviewPage() {
  const state = useOverview(loadCareers);
  return (
    <OverviewPage eyebrow="Careers" title="Tổng quan tuyển dụng" description="Toàn cảnh vị trí đang tuyển và hồ sơ ứng viên, trước khi vào từng danh sách." action={{ to: "/admin/applications", label: "Hồ sơ ứng tuyển" }} state={state}>
      {state.data && <Content data={state.data} />}
    </OverviewPage>
  );
}
