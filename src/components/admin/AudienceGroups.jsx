import { useState } from "react";
import { Check, Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import { btnGhost, btnSecondary, input, subtle } from "./ui/styles";

/** Hàng nút chọn nhóm nhận email; chọn được nhiều nhóm. allCount có giá trị thì thêm nút "Tất cả khách". */
export function GroupChips({ options, active, onToggle, onAll, allActive = false, allCount, disabled }) {
  const chip = (key, name, count, on, onClick) => (
    <button key={key} type="button" aria-pressed={on} disabled={disabled || !count} onClick={onClick}
      className={`inline-flex min-h-9 items-center gap-2 rounded-xl px-3 py-1.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${on ? "bg-cyan-300/[0.12] text-cyan-100 ring-1 ring-inset ring-cyan-300/50" : "bg-white/[0.04] text-ink-2 ring-1 ring-inset ring-white/[0.08] hover:text-ink-1"}`}>
      {on && <Check size={15} />}{name} <span className="opacity-70">{count}</span>
    </button>
  );
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Nhóm khách nhận email">
      {allCount !== undefined && chip("all", "Tất cả khách", allCount, allActive, onAll)}
      {options.map((option) => chip(option.key, option.name, option.count, active.has(option.key), () => onToggle(option.key)))}
    </div>
  );
}

/** Thêm, đổi tên, xoá nhóm khách. Các hàm trả về true khi lưu thành công. */
export function GroupManager({ groups, counts, busy, onCreate, onRename, onDelete }) {
  const [name, setName] = useState("");
  const [editing, setEditing] = useState(null);
  const create = async (event) => {
    event.preventDefault();
    if (name.trim() && await onCreate(name.trim())) setName("");
  };
  const rename = async (event) => {
    event.preventDefault();
    if (editing.name.trim() && await onRename(editing.id, editing.name.trim())) setEditing(null);
  };
  return (
    <div className={`${subtle} mt-4`}>
      <ul className="divide-y divide-white/[0.07]">
        {groups.map((group) => (
          <li key={group.id} className="flex min-h-12 items-center gap-2 py-1.5">
            {editing?.id === group.id ? (
              <form onSubmit={rename} className="flex min-w-0 flex-1 gap-2">
                <input autoFocus maxLength={60} className={input} value={editing.name} aria-label="Tên nhóm" onChange={(event) => setEditing({ ...editing, name: event.target.value })} />
                <button className={btnSecondary} disabled={busy}>Lưu</button>
                <button type="button" className={btnGhost} aria-label="Bỏ đổi tên" onClick={() => setEditing(null)}><X size={16} /></button>
              </form>
            ) : (
              <>
                <span className="min-w-0 flex-1 truncate text-sm font-semibold text-ink-1">{group.name} <span className="font-normal text-ink-3">· {counts.get(group.id) || 0} khách</span></span>
                <button type="button" className={btnGhost} disabled={busy} aria-label={`Đổi tên nhóm ${group.name}`} title="Đổi tên" onClick={() => setEditing({ id: group.id, name: group.name })}><Pencil size={16} /></button>
                <button type="button" className={btnGhost} disabled={busy} aria-label={`Xoá nhóm ${group.name}`} title="Xoá nhóm" onClick={() => onDelete(group)}><Trash2 size={16} /></button>
              </>
            )}
          </li>
        ))}
      </ul>
      <form onSubmit={create} className="mt-3 flex gap-2">
        <input maxLength={60} className={input} value={name} onChange={(event) => setName(event.target.value)} placeholder="Tên nhóm mới, ví dụ: Nhà cung cấp" aria-label="Tên nhóm mới" />
        <button className={btnSecondary} disabled={busy || !name.trim()}>{busy ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />} Thêm nhóm</button>
      </form>
    </div>
  );
}
