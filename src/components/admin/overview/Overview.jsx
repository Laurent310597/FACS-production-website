import { ArrowRight, CheckCircle2, RefreshCw } from "lucide-react";
import { Link } from "react-router-dom";
import { axisTicks } from "../../../lib/overviewMetrics";
import CountUp from "../ui/CountUp";
import { SkeletonCards } from "../ui/Skeleton";
import { btnPrimary, btnSecondary, card } from "../ui/styles";

const number = new Intl.NumberFormat("vi-VN");
const percent = (value, total) => (total ? `${Math.round((value / total) * 100)}%` : "0%");

/** Khung trang tổng quan: tiêu đề → số liệu và biểu đồ → quy trình → việc cần xử lý. */
export function OverviewPage({ eyebrow, title, description, action, state, children }) {
  const { data, error, loading, reload } = state;
  return (
    <>
      <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <div className="text-xs font-bold uppercase tracking-[0.18em] text-sunset">{eyebrow}</div>
          <h1 className="mt-3 text-3xl font-bold md:text-4xl">{title}</h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-ink-2">{description}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={reload} disabled={loading} className={btnSecondary}><RefreshCw size={16} className={loading ? "animate-spin" : ""} /> Làm mới</button>
          {action && <Link to={action.to} className={btnPrimary}>{action.label} <ArrowRight size={16} /></Link>}
        </div>
      </div>
      {error && <div role="alert" className="mt-6 rounded-2xl border border-red-300/20 bg-red-400/8 px-5 py-4 text-sm text-red-200">Không thể tải số liệu tổng quan: {error}</div>}
      {data ? <div className={`mt-7 space-y-6 transition-opacity ${loading ? "opacity-60" : ""}`}>{children}</div>
        : loading && <div className="mt-7"><SkeletonCards count={4} className="grid gap-4 md:grid-cols-2" /></div>}
    </>
  );
}

const tones = {
  cyan: "border-cyan-300/15 bg-cyan-300/[0.055] text-cyan-300",
  emerald: "border-emerald-300/15 bg-emerald-300/[0.055] text-emerald-300",
  amber: "border-amber-300/15 bg-amber-300/[0.055] text-amber-300",
  red: "border-red-300/15 bg-red-300/[0.055] text-red-300",
};

export function StatCard({ icon: Icon, label, value, note, tone = "cyan" }) {
  return (
    <div className={`facs-card facs-tile rounded-[20px] border p-4 sm:p-5 ${tones[tone]}`}>
      <div className="flex items-start justify-between gap-4"><Icon size={21} /><CountUp value={value} className="text-3xl font-black text-white" /></div>
      <div className="mt-5 text-sm font-semibold text-ink-1">{label}</div>
      <div className="mt-1 text-xs leading-relaxed text-ink-3">{note}</div>
    </div>
  );
}

export function StatGrid({ children }) {
  return <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">{children}</div>;
}

export function ChartGrid({ children }) {
  return <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">{children}</div>;
}

export function Panel({ title, description, children, link }) {
  return (
    <section className={`${card} min-w-0`}>
      <div className="flex items-start justify-between gap-4">
        <div><h2 className="text-xl font-semibold">{title}</h2>{description && <p className="mt-1 text-sm text-ink-3">{description}</p>}</div>
        {link && <Link to={link.to} className="shrink-0 text-sm font-semibold text-cyan-300 hover:text-cyan-200">{link.label}</Link>}
      </div>
      <div className="mt-6">{children}</div>
    </section>
  );
}

function Empty({ children = "Chưa có dữ liệu để vẽ biểu đồ." }) {
  return <div className="rounded-2xl bg-white/[0.03] px-5 py-8 text-center text-sm text-ink-3">{children}</div>;
}

/** Nhãn hiện khi rê chuột hoặc focus vào một phần của biểu đồ. */
function Tip({ align = "center", children }) {
  const position = { start: "left-0", center: "left-1/2 -translate-x-1/2", end: "right-0" }[align];
  return <span className={`pointer-events-none absolute bottom-full z-20 mb-2 hidden whitespace-nowrap rounded-lg border border-white/10 bg-cms-3 px-3 py-1.5 text-xs text-ink-2 shadow-xl group-hover:block group-focus-visible:block ${position}`}>{children}</span>;
}

/**
 * Cơ cấu trạng thái: một thanh chia phần, kèm chú giải đủ số lượng và tỷ lệ (cũng là bảng số liệu).
 * items: [{ label, value, color, icon? }]
 */
export function StatusBar({ items, unit, empty }) {
  const total = items.reduce((sum, item) => sum + item.value, 0);
  if (!total) return <Empty>{empty}</Empty>;
  const shown = items.filter((item) => item.value > 0);
  return (
    <div>
      <div className="flex gap-0.5">
        {shown.map((item, index) => (
          <div key={item.label} tabIndex={0} role="img" aria-label={`${item.label}: ${item.value} ${unit}, ${percent(item.value, total)}`} style={{ flexGrow: item.value, flexBasis: 0 }} className="group relative min-w-2 rounded py-1.5 outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/60">
            <div className="h-4 rounded transition group-hover:brightness-110" style={{ backgroundColor: item.color }} />
            <Tip align={shown.length === 1 ? "center" : index === 0 ? "start" : index === shown.length - 1 ? "end" : "center"}><strong className="text-ink-1">{number.format(item.value)} {unit}</strong> · {item.label}</Tip>
          </div>
        ))}
      </div>
      <dl className="mt-4 divide-y divide-white/[0.06]">
        {items.map((item) => (
          <div key={item.label} className="flex items-center gap-3 py-2.5 text-sm">
            <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-[3px]" style={{ backgroundColor: item.color }} />
            <dt className="flex min-w-0 flex-1 items-center gap-2 text-ink-2">{item.icon && <item.icon size={15} className="shrink-0" />}{item.label}</dt>
            <dd className="font-semibold tabular-nums text-ink-1">{number.format(item.value)}</dd>
            <dd className="w-11 text-right text-xs tabular-nums text-ink-3">{percent(item.value, total)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** So sánh độ lớn giữa các nhóm: thanh ngang một màu, số ở cuối hàng. */
export function BarList({ items, unit, empty }) {
  const max = Math.max(0, ...items.map((item) => item.value));
  if (!max) return <Empty>{empty}</Empty>;
  return (
    <dl className="space-y-4">
      {items.map((item) => (
        <div key={item.label} title={`${item.label}: ${item.value} ${unit}`}>
          <div className="mb-1.5 flex items-baseline justify-between gap-4 text-sm"><dt className="min-w-0 text-ink-2">{item.label}</dt><dd className="font-semibold tabular-nums text-ink-1">{number.format(item.value)}</dd></div>
          <div className="h-2.5 rounded-r bg-[var(--viz-track)]">{item.value > 0 && <div className="h-full min-w-1 rounded-r bg-[var(--viz-1)]" style={{ width: `${(item.value / max) * 100}%` }} />}</div>
        </div>
      ))}
    </dl>
  );
}

/** Diễn biến theo tháng: cột một màu, trục số chẵn, nhãn ở cột cao nhất; số từng tháng xem khi rê chuột hoặc trong bảng. */
export function MonthColumns({ months, unit, empty }) {
  const max = Math.max(0, ...months.map((month) => month.value));
  if (!max) return <Empty>{empty}</Empty>;
  const ticks = axisTicks(max);
  const top = ticks[ticks.length - 1];
  const peak = months.findLastIndex((month) => month.value === max);
  return (
    <div>
      <div className="flex gap-3">
        <div className="relative h-44 w-5 shrink-0 text-right text-[11px] tabular-nums text-ink-3" aria-hidden="true">
          {ticks.map((tick) => <span key={tick} className="absolute right-0 translate-y-1/2 leading-none" style={{ bottom: `${(tick / top) * 100}%` }}>{number.format(tick)}</span>)}
        </div>
        <div className="min-w-0 flex-1">
          <div className="relative h-44">
            {ticks.map((tick) => <div key={tick} className="absolute inset-x-0 h-px bg-[var(--viz-grid)]" style={{ bottom: `${(tick / top) * 100}%` }} />)}
            <div className="absolute inset-0 flex">
              {months.map((month, index) => (
                <div key={month.key} tabIndex={0} role="img" aria-label={`${month.title}: ${month.value} ${unit}`} className="group relative flex h-full min-w-0 flex-1 items-end justify-center rounded outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/60">
                  <div className="relative w-3/5 max-w-6 rounded-t bg-[var(--viz-1)] transition group-hover:brightness-110" style={{ height: `${(month.value / top) * 100}%` }}>
                    {index === peak && <span className="absolute inset-x-0 bottom-full mb-1 text-center text-xs font-semibold text-ink-1 group-hover:invisible">{number.format(month.value)}</span>}
                    <Tip align={index < 2 ? "start" : index > months.length - 3 ? "end" : "center"}><strong className="text-ink-1">{number.format(month.value)} {unit}</strong> · {month.title}</Tip>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-2 flex text-center text-[11px] text-ink-3" aria-hidden="true">{months.map((month) => <span key={month.key} className="min-w-0 flex-1">{month.label}</span>)}</div>
        </div>
      </div>
      <details className="mt-4 text-sm">
        <summary className="cursor-pointer text-xs font-semibold text-ink-3 hover:text-ink-1">Xem bảng số liệu</summary>
        <table className="mt-3 w-full text-left text-sm">
          <thead><tr className="text-xs text-ink-3"><th className="py-1.5 font-semibold">Tháng</th><th className="py-1.5 text-right font-semibold">Số {unit}</th></tr></thead>
          <tbody>{months.map((month) => <tr key={month.key} className="border-t border-white/[0.06]"><td className="py-1.5 text-ink-2">{month.title}</td><td className="py-1.5 text-right tabular-nums text-ink-1">{number.format(month.value)}</td></tr>)}</tbody>
        </table>
      </details>
    </div>
  );
}

/** Quy trình của phần hành: các bước theo thứ tự, số việc đang nằm ở mỗi bước và đường dẫn tới chỗ xử lý. */
export function ProcessFlow({ steps }) {
  return (
    <Panel title="Quy trình" description="Số việc đang nằm ở từng bước. Bấm vào một bước để mở phần chi tiết.">
      <ol className="grid gap-3 sm:grid-cols-2 xl:flex">
        {steps.map((step, index) => (
          <li key={step.label} className="min-w-0 xl:flex-1">
            <Link to={step.to} className="group flex h-full flex-col rounded-2xl bg-white/[0.03] p-4 ring-1 ring-inset ring-white/[0.05] transition hover:ring-cyan-300/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/60">
              <span className="flex items-center justify-between text-xs font-semibold text-ink-3">Bước {index + 1}<ArrowRight size={14} className="transition group-hover:translate-x-0.5 group-hover:text-cyan-300" /></span>
              <span className="mt-3 text-2xl font-black text-white">{number.format(step.value)}</span>
              <span className="mt-1 text-sm font-semibold text-ink-1">{step.label}</span>
              <span className="mt-1 text-xs leading-relaxed text-ink-3">{step.note}</span>
            </Link>
          </li>
        ))}
      </ol>
    </Panel>
  );
}

const MAX_ATTENTION = 8;

/** Việc cần xử lý: items: [{ id, title, reason, to }] */
export function AttentionList({ items, clear }) {
  const hidden = items.length - MAX_ATTENTION;
  return (
    <Panel title="Cần xử lý" description={items.length ? `${items.length} việc đang chờ` : undefined}>
      {items.length === 0 ? <div className="flex items-center justify-center gap-2 rounded-2xl border border-emerald-300/10 bg-emerald-300/[0.04] px-5 py-7 text-sm text-emerald-200"><CheckCircle2 size={17} /> {clear}</div> : (
        <ul className="divide-y divide-white/[0.06]">
          {items.slice(0, MAX_ATTENTION).map((item) => (
            <li key={item.id} className="flex flex-col gap-3 py-3.5 first:pt-0 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1"><div className="truncate font-semibold text-ink-1">{item.title}</div><div className="mt-0.5 text-xs text-ink-3">{item.reason}</div></div>
              <Link to={item.to} className="inline-flex items-center gap-2 self-start rounded-xl border border-white/10 px-3 py-2 text-xs font-semibold text-ink-2 hover:border-cyan-200/30 hover:text-cyan-200">Mở <ArrowRight size={14} /></Link>
            </li>
          ))}
          {hidden > 0 && <li className="pt-3.5 text-xs text-ink-3">Còn {hidden} việc khác trong danh sách chi tiết.</li>}
        </ul>
      )}
    </Panel>
  );
}
