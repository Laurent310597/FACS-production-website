import { CheckCircle2, CircleAlert, Clock3, Inbox, MessageCircleReply, MessagesSquare } from "lucide-react";
import { AttentionList, BarList, ChartGrid, MonthColumns, OverviewPage, Panel, ProcessFlow, StatCard, StatGrid, StatusBar } from "../../components/admin/overview/Overview";
import { useOverview } from "../../components/admin/overview/useOverview";
import { countByLabel, countByMonth, daysSince, fetchAllRows, recentMonths } from "../../lib/overviewMetrics";
import { formEmailResults, hasFailedEmail, inquiryStatuses } from "../../lib/submissionStatus";
import { supabase } from "../../lib/supabaseClient";

async function loadInquiries() {
  const inquiries = await fetchAllRows(() => supabase.from("contact_inquiries")
    .select("id,full_name,company_name,service_interest,status,internal_email_status,receipt_email_status,submitted_at")
    .order("submitted_at", { ascending: false }).order("id"));
  return { inquiries, now: new Date() };
}

function summarize({ inquiries, now }) {
  const count = (status) => inquiries.filter((row) => row.status === status).length;
  const real = inquiries.filter((row) => row.status !== "spam");
  const name = (row) => [row.full_name, row.company_name].filter(Boolean).join(" · ");
  const open = inquiries.filter((row) => row.status === "new" || row.status === "in_progress");
  return {
    count, real,
    email: formEmailResults(inquiries),
    byService: countByLabel(real, (row) => row.service_interest || "Tư vấn chung"),
    byMonth: countByMonth(real, "submitted_at", recentMonths(12, now)),
    attention: [
      ...inquiries.filter(hasFailedEmail).map((row) => ({ id: `mail-${row.id}`, title: name(row), reason: "Email tự động của yêu cầu này gửi thất bại, cần gửi lại", to: "/admin/inquiries" })),
      ...open.filter((row) => !hasFailedEmail(row)).map((row) => ({ id: row.id, title: name(row), reason: `${inquiryStatuses[row.status]}, đã chờ ${daysSince(row.submitted_at, now)} ngày`, to: "/admin/inquiries" })),
    ],
  };
}

function Content({ data }) {
  const m = summarize(data);
  const colors = ["var(--viz-1)", "var(--viz-2)", "var(--viz-3)", "var(--viz-4)", "var(--viz-5)"];
  return (
    <>
      <StatGrid>
        <StatCard icon={Inbox} label="Yêu cầu mới" value={m.count("new")} note="Chưa có người xử lý" tone="amber" />
        <StatCard icon={Clock3} label="Đang xử lý" value={m.count("in_progress")} note="Đang trao đổi với khách hàng" />
        <StatCard icon={MessageCircleReply} label="Đã phản hồi" value={m.count("replied")} note={`${m.count("closed")} yêu cầu đã đóng`} tone="emerald" />
        <StatCard icon={MessagesSquare} label="Tổng yêu cầu" value={m.real.length} note={`Không tính ${m.count("spam")} spam`} />
      </StatGrid>
      <ChartGrid>
        <Panel title="Yêu cầu theo trạng thái" link={{ to: "/admin/inquiries", label: "Mở danh sách" }}>
          <StatusBar unit="yêu cầu" empty="Chưa nhận yêu cầu nào." items={Object.entries(inquiryStatuses).map(([value, label], index) => ({ label, value: m.count(value), color: colors[index] }))} />
        </Panel>
        <Panel title="Yêu cầu nhận theo tháng" description="12 tháng gần nhất, không tính spam"><MonthColumns months={m.byMonth} unit="yêu cầu" empty="Chưa có yêu cầu trong 12 tháng gần nhất." /></Panel>
        <Panel title="Dịch vụ khách quan tâm" description="Theo lựa chọn trên biểu mẫu liên hệ"><BarList items={m.byService} unit="yêu cầu" empty="Chưa nhận yêu cầu nào." /></Panel>
        <Panel title="Email tự động của yêu cầu" description="Mỗi yêu cầu có một email báo nội bộ và một email xác nhận" link={{ to: "/admin/form-email", label: "Mở mẫu email" }}>
          <StatusBar unit="email" empty="Chưa có email nào." items={[
            { label: "Đã gửi", value: m.email.sent, color: "var(--viz-good)", icon: CheckCircle2 },
            { label: "Đang chờ", value: m.email.waiting, color: "var(--viz-warn)", icon: Clock3 },
            { label: "Thất bại", value: m.email.failed, color: "var(--viz-bad)", icon: CircleAlert },
          ]} />
        </Panel>
      </ChartGrid>
      <ProcessFlow steps={[
        { label: "Yêu cầu mới", value: m.count("new"), note: "Website tự gửi email xác nhận", to: "/admin/inquiries" },
        { label: "Đang xử lý", value: m.count("in_progress"), note: "Người phụ trách đang trao đổi", to: "/admin/inquiries" },
        { label: "Đã phản hồi", value: m.count("replied"), note: "Đã trả lời khách hàng", to: "/admin/inquiries" },
        { label: "Đã đóng", value: m.count("closed"), note: "Hoàn tất", to: "/admin/inquiries" },
      ]} />
      <AttentionList items={m.attention} clear="Không có yêu cầu nào đang chờ." />
    </>
  );
}

export default function AdminContactOverviewPage() {
  const state = useOverview(loadInquiries);
  return (
    <OverviewPage eyebrow="Contact" title="Tổng quan liên hệ" description="Toàn cảnh yêu cầu từ khách hàng, trước khi vào danh sách chi tiết." action={{ to: "/admin/inquiries", label: "Yêu cầu liên hệ" }} state={state}>
      {state.data && <Content data={state.data} />}
    </OverviewPage>
  );
}
