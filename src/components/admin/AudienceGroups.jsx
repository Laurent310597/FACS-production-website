import { useState } from "react";
import { Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import { btnGhost, btnSecondary, input, subtle } from "./ui/styles";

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
