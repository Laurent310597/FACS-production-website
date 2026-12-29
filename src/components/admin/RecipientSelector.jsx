import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Link } from "react-router-dom";
import { groupKey, groupOptions } from "../../lib/audienceGroups";
import { badge, input } from "./ui/styles";

const shortDate = (iso) => (iso ? new Date(iso).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", year: "numeric" }) : "");
const matches = (contact, query) => !query || [contact.email, contact.name, contact.company].some((value) => (value || "").toLowerCase().includes(query));

function ContactText({ contact }) {
  return (
    <span className="min-w-0 flex-1">
      <span className="block truncate text-sm font-semibold text-ink-1">{contact.email}</span>
      <span className="block truncate text-xs text-ink-3">{[contact.name, contact.company].filter(Boolean).join(" · ") || "Chưa có tên"}</span>
    </span>
  );
}

function ReceivedBadge({ received }) {
  if (!received) return null;
  return <span className={`${badge} shrink-0 ${received.status === "sent" ? "bg-emerald-400/10 text-emerald-300" : "bg-amber-300/10 text-amber-200"}`}>{received.status === "sent" ? `Đã nhận ${shortDate(received.at).slice(0, 5)}` : "Đang gửi"}</span>;
}

const listClass = "max-h-80 divide-y divide-white/[0.06] overflow-y-auto rounded-xl bg-white/[0.02] ring-1 ring-inset ring-white/[0.06]";

/** Chọn một nhóm từ danh sách thả xuống rồi xem nhanh khách trong nhóm. */
function GroupPicker({ audience, groups, value, onChange, disabled }) {
  const options = useMemo(() => groupOptions(groups, audience), [groups, audience]);
  const members = useMemo(() => (value ? audience.filter((contact) => groupKey(contact) === value) : []), [audience, value]);
  return (
    <div className="mt-3 space-y-2.5">
      <select className={input} value={value} disabled={disabled} aria-label="Chọn nhóm khách" onChange={(event) => onChange(event.target.value)}>
        <option value="">Chọn nhóm khách…</option>
        {options.map((option) => <option key={option.key} value={option.key} disabled={!option.count}>{option.name} ({option.count} khách)</option>)}
      </select>
      {value && (
        <ul className={listClass} aria-label="Khách trong nhóm">
          {members.map((contact) => <li key={contact.id} className="flex items-center gap-3 px-3 py-2.5"><ContactText contact={contact} /><ReceivedBadge received={contact.received} /></li>)}
        </ul>
      )}
    </div>
  );
}

/** Tick từng khách. showReceived: có thêm bộ lọc ai đã nhận email của tháng đang chọn. */
function TickPicker({ audience, selected, onChange, disabled, showReceived, renderAction }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState(showReceived ? "new" : "all");
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return audience.filter((c) => (filter === "all" || (filter === "new" ? !c.received : Boolean(c.received))) && matches(c, q));
  }, [audience, filter, query]);
  const received = audience.filter((c) => c.received).length;
  const toggle = (id) => { const next = new Set(selected); if (next.has(id)) next.delete(id); else next.add(id); onChange(next); };
  const chip = (key, label, count) => (
    <button key={key} type="button" onClick={() => setFilter(key)} className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${filter === key ? "bg-cyan-300/[0.12] text-cyan-100 ring-1 ring-inset ring-cyan-300/50" : "text-ink-3 hover:bg-white/[0.05] hover:text-ink-1"}`}>{label} <span className="opacity-70">{count}</span></button>
  );
  return (
    <div className="mt-3 space-y-2.5">
      <div className="relative"><Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" /><input className={`${input} pl-9`} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Tìm email, tên, công ty…" aria-label="Tìm khách hàng" /></div>
      {showReceived && <div className="flex flex-wrap gap-1">{chip("new", "Chưa nhận tháng này", audience.length - received)}{chip("received", "Đã nhận", received)}{chip("all", "Tất cả", audience.length)}</div>}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-3">
        <span aria-live="polite">Đã chọn <strong className="text-ink-1">{selected.size}</strong> khách</span>
        <span className="flex gap-3">
          <button type="button" className="font-semibold text-cyan-300 hover:text-cyan-200 disabled:opacity-40" disabled={disabled || !visible.length} onClick={() => onChange(new Set([...selected, ...visible.map((c) => c.id)]))}>Chọn tất cả đang hiện</button>
          <button type="button" className="font-semibold text-ink-2 hover:text-ink-1 disabled:opacity-40" disabled={disabled || !selected.size} onClick={() => onChange(new Set())}>Bỏ chọn</button>
        </span>
      </div>
      <ul className={listClass} aria-label="Danh sách khách để tick chọn">
        {visible.length === 0 ? <li className="px-3 py-6 text-center text-xs text-ink-3">Không có khách hàng phù hợp.</li> : visible.map((c) => (
          <li key={c.id} className={`flex items-center gap-2 pr-3 transition hover:bg-white/[0.04] ${selected.has(c.id) ? "bg-cyan-300/[0.08]" : ""}`}>
            <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 px-3 py-2.5">
              <input type="checkbox" className="shrink-0" checked={selected.has(c.id)} disabled={disabled} onChange={() => toggle(c.id)} />
              <ContactText contact={c} />
            </label>
            <ReceivedBadge received={c.received} />
            {renderAction?.(c)}
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Ba cách chọn người nhận, dùng chung cho mọi trang gửi email: tất cả, theo nhóm, tick chọn.
 * audience: [{ id, email, name, company, group_id, received? }], chỉ gồm khách đang nhận email.
 * groups = null khi cơ sở dữ liệu chưa có nhóm: ẩn cách gửi theo nhóm.
 */
export default function RecipientSelector({ audience, groups, mode, onMode, group, onGroup, selected, onSelected, disabled, showReceived = false, renderAction }) {
  const modes = [["all", `Tất cả (${audience.length})`], ...(groups ? [["group", "Theo nhóm"]] : []), ["selected", "Tick chọn"]];
  return (
    <>
      <div className={`mt-3 grid gap-1 rounded-xl bg-white/[0.04] p-1 ring-1 ring-inset ring-white/[0.06] ${groups ? "grid-cols-3" : "grid-cols-2"}`} role="radiogroup" aria-label="Người nhận">
        {modes.map(([value, text]) => (
          <button key={value} type="button" role="radio" aria-checked={mode === value} disabled={disabled} onClick={() => onMode(value)}
            className={`h-9 rounded-lg px-1 text-sm font-semibold transition ${mode === value ? "bg-cms-3 text-ink-1 shadow ring-1 ring-inset ring-cyan-300/30" : "text-ink-3 hover:text-ink-1"}`}>{text}</button>
        ))}
      </div>
      {mode === "group" && <GroupPicker audience={audience} groups={groups} value={group} onChange={onGroup} disabled={disabled} />}
      {mode === "selected" && <TickPicker audience={audience} selected={selected} onChange={onSelected} disabled={disabled} showReceived={showReceived} renderAction={renderAction} />}
      <p className="mt-2 text-xs text-ink-3">Thêm, sửa khách hoặc đổi nhóm ở <Link to="/admin/audience" className="font-semibold text-cyan-300 hover:text-cyan-200">Danh sách khách nhận email</Link>.</p>
    </>
  );
}
