import { CheckCircle2, CircleAlert, Clock3, FlaskConical, Send, Users } from "lucide-react";
import { Link } from "react-router-dom";
import { AttentionList, BarList, ChartGrid, MonthColumns, OverviewPage, Panel, StatCard, StatGrid, StatusBar } from "../../components/admin/overview/Overview";
import { useOverview } from "../../components/admin/overview/useOverview";
import { groupOptions, loadAudienceGroups } from "../../lib/audienceGroups";
import { canSelectContact, loadEmailAudience } from "../../lib/emailAudience";
import { countByMonth, daysSince, fetchAllRows, recentMonths } from "../../lib/overviewMetrics";
import { formatVietnamDateTime } from "../../lib/publication";
import { supabase } from "../../lib/supabaseClient";

const flows = [
  { id: "insights", name: "Insights", trigger: "Bài viết được đăng hoặc đến giờ hẹn", check: "Xem trước, gửi thử, admin xác nhận", sender: "infor@facs.vn", receiver: "Khách trong danh sách nhận email", to: "/admin/email" },
  { id: "legal", name: "Legal Calendar", trigger: "Admin chọn tháng cần gửi", check: "Xem trước, gửi thử, admin xác nhận", sender: "infor@facs.vn", receiver: "Khách trong danh sách nhận email", to: "/admin/legal-email" },
  { id: "careers", name: "Careers", trigger: "Ứng viên nộp hồ sơ trên website", check: "Tự động, không cần duyệt", sender: "hr@facs.vn", receiver: "Ứng viên và bộ phận nhân sự", to: "/admin/applications" },
  { id: "contact", name: "Contact", trigger: "Khách gửi biểu mẫu liên hệ", check: "Tự động, không cần duyệt", sender: "contact@facs.vn", receiver: "Khách hàng và bộ phận tư vấn", to: "/admin/inquiries" },
];

/** Gộp ba nhật ký email của CMS về một dạng: { id, flow, test, status, at, customers } */
async function loadEmailLogs() {
  const logs = (table, columns) => fetchAllRows(() => supabase.from(table).select(`id,status,delivery_type,created_at,${columns}`).order("created_at", { ascending: false }).order("id"));
  const [insights, legal, forms, contacts, groups] = await Promise.all([
    logs("insight_email_delivery_logs", "bcc_count"),
    logs("legal_calendar_email_deliveries", "bcc_count"),
    logs("submission_email_logs", "sender_email"),
    loadEmailAudience(supabase),
    loadAudienceGroups(supabase),
  ]);
  const row = (log, flow, customers) => ({ id: log.id, flow, test: log.delivery_type === "test", status: log.status, at: log.created_at, customers });
  return {
    now: new Date(),
    audience: groupOptions(groups, contacts.filter(canSelectContact)).map((group) => ({ label: group.name, value: group.count })),
    logs: [
      ...insights.map((log) => row(log, "insights", log.bcc_count || 0)),
      ...legal.map((log) => row(log, "legal", log.bcc_count || 0)),
      ...forms.map((log) => row(log, log.sender_email === "hr@facs.vn" ? "careers" : "contact", log.delivery_type === "receipt" ? 1 : 0)),
    ].sort((a, b) => b.at.localeCompare(a.at)),
  };
}

function summarize({ logs, now }) {
  const real = logs.filter((log) => !log.test);
  const pick = (status) => real.filter((log) => log.status === status);
  const sent = pick("sent");
  const failed = real.filter((log) => log.status === "failed" || log.status === "skipped");
  const nameOf = Object.fromEntries(flows.map((flow) => [flow.id, flow]));
  const issue = (log, text) => ({ id: log.id, title: `Email ${nameOf[log.flow].name}`, reason: `${text} lúc ${formatVietnamDateTime(log.at)}`, to: nameOf[log.flow].to });
  return {
    sent, failed,
    processing: pick("processing"),
    tests: logs.length - real.length,
    customers: sent.reduce((sum, log) => sum + log.customers, 0),
    byFlow: flows.map((flow) => ({ label: flow.name, value: sent.filter((log) => log.flow === flow.id).length })),
    byMonth: countByMonth(sent, "at", recentMonths(12, now)),
    lastSent: Object.fromEntries(flows.map((flow) => [flow.id, sent.find((log) => log.flow === flow.id)?.at])),
    attention: [
      ...pick("processing").filter((log) => now.getTime() - Date.parse(log.at) > 30 * 60 * 1000).map((log) => issue(log, "Chưa rõ kết quả gửi")),
      ...failed.filter((log) => daysSince(log.at, now) <= 30).map((log) => issue(log, "Gửi thất bại")),
    ],
  };
}

function Content({ data }) {
  const m = summarize(data);
  return (
    <>
      <StatGrid>
        <StatCard icon={Send} label="Email đã gửi" value={m.sent.length} note="Từ cả bốn phần hành, không tính email thử" tone="emerald" />
        <StatCard icon={Users} label="Lượt khách nhận" value={m.customers} note="Một khách nhận nhiều email được tính nhiều lượt" />
        <StatCard icon={CircleAlert} label="Gửi thất bại" value={m.failed.length} note="Tính theo toàn bộ nhật ký" tone="red" />
        <StatCard icon={FlaskConical} label="Email thử" value={m.tests} note="Chỉ gửi nội bộ để kiểm tra" />
      </StatGrid>
      <ChartGrid>
        <Panel title="Kết quả gửi" description="Toàn bộ nhật ký, không tính email thử">
          <StatusBar unit="email" empty="Chưa có email nào được gửi." items={[
            { label: "Thành công", value: m.sent.length, color: "var(--viz-good)", icon: CheckCircle2 },
            { label: "Đang xử lý", value: m.processing.length, color: "var(--viz-warn)", icon: Clock3 },
            { label: "Thất bại", value: m.failed.length, color: "var(--viz-bad)", icon: CircleAlert },
          ]} />
        </Panel>
        <Panel title="Email theo phần hành" description="Số email gửi thành công"><BarList items={m.byFlow} unit="email" empty="Chưa có email nào được gửi." /></Panel>
      </ChartGrid>
      <Panel title="Email gửi theo tháng" description="Gửi thành công trong 12 tháng gần nhất"><MonthColumns months={m.byMonth} unit="email" empty="Chưa có email nào trong 12 tháng gần nhất." /></Panel>
      <Panel title="Khách nhận email theo nhóm" description="Số khách đang nhận email, dùng chung cho Insights và Legal Calendar" link={{ to: "/admin/audience", label: "Mở danh sách khách" }}>
        <BarList items={data.audience} unit="khách" empty="Chưa có khách nào trong danh sách." />
      </Panel>
      <Panel title="Quy trình từng loại email" description="Khi nào email được gửi, ai duyệt và gửi cho ai" link={{ to: "/admin/form-email", label: "Mở mẫu email" }}>
        <div className="grid gap-4 md:grid-cols-2">
          {flows.map((flow) => (
            <Link key={flow.id} to={flow.to} className="block rounded-2xl bg-white/[0.03] p-5 ring-1 ring-inset ring-white/[0.05] transition hover:ring-cyan-300/50">
              <div className="flex items-baseline justify-between gap-3"><span className="font-semibold text-ink-1">{flow.name}</span><span className="text-xs text-ink-3">{m.lastSent[flow.id] ? `Gần nhất ${formatVietnamDateTime(m.lastSent[flow.id])}` : "Chưa gửi lần nào"}</span></div>
              <dl className="mt-4 grid grid-cols-[84px_1fr] gap-x-3 gap-y-2 text-sm">
                {[["Bắt đầu khi", flow.trigger], ["Kiểm duyệt", flow.check], ["Gửi từ", flow.sender], ["Người nhận", flow.receiver]].map(([term, value]) => <div key={term} className="contents"><dt className="text-ink-3">{term}</dt><dd className="text-ink-2">{value}</dd></div>)}
              </dl>
            </Link>
          ))}
        </div>
      </Panel>
      <AttentionList items={m.attention} clear="Không có email lỗi trong 30 ngày gần nhất." />
    </>
  );
}

export default function AdminAutomationOverviewPage() {
  const state = useOverview(loadEmailLogs);
  return (
    <OverviewPage eyebrow="Automation & Data" title="Tổng quan email và dữ liệu khách" description="Toàn cảnh mọi email gửi từ CMS và danh sách khách nhận email." action={{ to: "/admin/form-email", label: "Mẫu email" }} state={state}>
      {state.data && <Content data={state.data} />}
    </OverviewPage>
  );
}
