import { useEffect, useMemo, useRef, useState } from "react";
import { Download, Loader2, Pencil, Plus, Search, Tags, Trash2, Upload, UserMinus, UserRoundCheck, X } from "lucide-react";
import { GroupManager } from "../../components/admin/AudienceGroups";
import EmailPagination from "../../components/admin/EmailPagination";
import { useConfirm } from "../../components/admin/ui/confirmContext";
import { badge, btnDanger, btnGhost, btnPrimary, btnSecondary, card, input, label } from "../../components/admin/ui/styles";
import { useToast } from "../../components/admin/ui/toastContext";
import { groupKey, groupOptions, importRows, loadAudienceGroups, NO_GROUP, NO_GROUP_LABEL, planAudienceImport, readAudienceFile } from "../../lib/audienceGroups";
import { loadEmailAudience } from "../../lib/emailAudience";
import { supabase } from "../../lib/supabaseClient";

// Nơi duy nhất quản lý khách nhận email. Insights và Legal Calendar chỉ đọc danh sách này để gửi.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const table = () => supabase.from("insight_email_audience");
const emptyContact = { email: "", display_name: "", company_name: "", group_id: "", status: "subscribed" };

async function check(request) {
  const { data, error } = await request;
  if (error) throw new Error(error.code === "23505" ? "Email hoặc tên nhóm này đã có." : error.message);
  return data;
}

function csvEscape(value) {
  const text = String(value ?? "");
  return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

function ContactDialog({ contact, groups, busy, onClose, onSave }) {
  const [form, setForm] = useState(() => ({ ...emptyContact, ...Object.fromEntries(Object.keys(emptyContact).map((key) => [key, contact[key] || emptyContact[key]])) }));
  const dialog = useRef(null);
  useEffect(() => {
    const previous = document.activeElement;
    dialog.current?.querySelector("input")?.focus();
    return () => previous?.focus?.();
  }, []);
  const field = (key, text, props = {}) => (
    <label className="block"><span className={label}>{text}</span>
      <input className={input} value={form[key]} onChange={(event) => setForm({ ...form, [key]: event.target.value })} {...props} /></label>
  );
  const title = contact.id ? "Sửa thông tin khách" : "Thêm khách";
  return (
    <div role="presentation" onClick={busy ? undefined : onClose} onKeyDown={(event) => { if (event.key === "Escape" && !busy) onClose(); }} className="fixed inset-0 z-[140] flex items-center justify-center bg-[#020811]/90 p-4 backdrop-blur-md">
      <form ref={dialog} role="dialog" aria-modal="true" aria-label={title} onClick={(event) => event.stopPropagation()} onSubmit={(event) => { event.preventDefault(); onSave(form); }}
        className="max-h-[92dvh] w-full max-w-lg space-y-4 overflow-y-auto rounded-[20px] border border-cyan-200/20 bg-cms-2 p-6">
        <div className="flex items-center justify-between gap-4"><h2 className="text-xl font-bold">{title}</h2><button type="button" className={btnGhost} disabled={busy} onClick={onClose} aria-label="Đóng"><X size={18} /></button></div>
        {field("email", "Email", { required: true, type: "email" })}
        {field("display_name", "Tên khách")}
        {field("company_name", "Công ty")}
        {groups && (
          <label className="block"><span className={label}>Nhóm</span>
            <select className={input} value={form.group_id} onChange={(event) => setForm({ ...form, group_id: event.target.value })}>
              <option value="">{NO_GROUP_LABEL}</option>
              {groups.map((group) => <option key={group.id} value={group.id}>{group.name}</option>)}
            </select></label>
        )}
        <label className="block"><span className={label}>Trạng thái</span>
          <select className={input} value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>
            <option value="subscribed">Đang nhận email</option>
            <option value="unsubscribed">Đã ngừng nhận</option>
          </select></label>
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" className={btnSecondary} disabled={busy} onClick={onClose}>Huỷ</button>
          <button className={btnPrimary} disabled={busy}>{busy && <Loader2 size={16} className="animate-spin" />} Lưu</button>
        </div>
      </form>
    </div>
  );
}

export default function AdminAudiencePage() {
  const [audience, setAudience] = useState([]);
  const [groups, setGroups] = useState(null); // null: cơ sở dữ liệu chưa có nhóm
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [groupFilter, setGroupFilter] = useState("all");
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [checked, setChecked] = useState(() => new Set());
  const [managing, setManaging] = useState(false);
  const [editing, setEditing] = useState(null);
  const confirm = useConfirm();
  const toast = useToast();

  const refresh = async () => {
    const [contacts, groupRows] = await Promise.all([loadEmailAudience(supabase), loadAudienceGroups(supabase)]);
    setAudience(contacts);
    setGroups(groupRows);
    setChecked((current) => { const ids = new Set(contacts.map((contact) => contact.id)); return new Set([...current].filter((id) => ids.has(id))); });
  };

  useEffect(() => {
    let alive = true;
    Promise.all([loadEmailAudience(supabase), loadAudienceGroups(supabase)])
      .then(([contacts, groupRows]) => { if (alive) { setAudience(contacts); setGroups(groupRows); } })
      .catch((error) => { if (alive) setLoadError(error.message); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  // Mọi thao tác ghi: chạy, tải lại danh sách từ cơ sở dữ liệu rồi mới báo kết quả.
  const run = async (action, success) => {
    setBusy(true);
    try {
      const result = await action();
      await refresh();
      if (success) toast.success(success);
      return result ?? true;
    } catch (error) {
      toast.error(error.message);
      await refresh().catch(() => {});
      return false;
    } finally {
      setBusy(false);
    }
  };

  const inChunks = async (ids, action) => { for (let start = 0; start < ids.length; start += 100) await check(action(ids.slice(start, start + 100))); };

  const options = useMemo(() => groupOptions(groups, audience), [groups, audience]);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return audience.filter((contact) => (status === "all" || contact.status === status)
      && (groupFilter === "all" || groupKey(contact) === groupFilter)
      && (!q || `${contact.email} ${contact.display_name || ""} ${contact.company_name || ""}`.toLowerCase().includes(q)));
  }, [audience, query, status, groupFilter]);
  const currentPage = Math.min(page, Math.max(0, Math.ceil(filtered.length / pageSize) - 1));
  const rows = filtered.slice(currentPage * pageSize, (currentPage + 1) * pageSize);
  const allChecked = filtered.length > 0 && filtered.every((contact) => checked.has(contact.id));
  const subscribed = audience.filter((contact) => contact.status === "subscribed").length;
  const toggle = (contacts, on) => setChecked((current) => { const next = new Set(current); contacts.forEach(({ id }) => (on ? next.add(id) : next.delete(id))); return next; });

  const saveContact = async (form) => {
    const email = form.email.trim().toLowerCase();
    if (!EMAIL_RE.test(email)) { toast.error("Email khách hàng chưa hợp lệ."); return; }
    if (audience.some((contact) => contact.id !== editing.id && String(contact.email).toLowerCase() === email)) { toast.error("Email này đã có trong danh sách."); return; }
    const row = { email, display_name: form.display_name.trim() || null, company_name: form.company_name.trim() || null, status: form.status, ...(groups ? { group_id: form.group_id || null } : {}) };
    const saved = await run(() => check(editing.id ? table().update(row).eq("id", editing.id)
      : table().insert({ ...row, language: "both", consent_source: "Existing client relationship", consent_at: new Date().toISOString() })), editing.id ? "Đã lưu thông tin khách." : "Đã thêm khách.");
    if (saved) setEditing(null);
  };

  const assign = (contacts, value) => {
    const name = groups.find((group) => group.id === value)?.name || NO_GROUP_LABEL;
    return run(() => inChunks(contacts.map((contact) => contact.id), (ids) => table().update({ group_id: value === NO_GROUP ? null : value }).in("id", ids)),
      `Đã chuyển ${contacts.length === 1 ? contacts[0].email : `${contacts.length} khách`} sang nhóm "${name}".`);
  };

  const remove = async (contacts) => {
    const one = contacts.length === 1;
    const ok = await confirm({ title: one ? `Xoá ${contacts[0].email} khỏi danh sách?` : `Xoá ${contacts.length} khách khỏi danh sách?`,
      message: "Không khôi phục được. Nếu chỉ muốn tạm dừng gửi email, hãy dùng nút Ngừng gửi.", confirmText: "Xoá", danger: true });
    if (ok) await run(() => inChunks(contacts.map((contact) => contact.id), (ids) => table().delete().in("id", ids)), one ? "Đã xoá khách." : `Đã xoá ${contacts.length} khách.`);
  };

  const switchStatus = (contact) => {
    const next = contact.status === "subscribed" ? "unsubscribed" : "subscribed";
    return run(() => check(table().update({ status: next }).eq("id", contact.id)), next === "subscribed" ? `${contact.email} nhận email trở lại.` : `Đã ngừng gửi email cho ${contact.email}.`);
  };

  const deleteGroup = async (group) => {
    const count = options.find((option) => option.key === group.id)?.count || 0;
    const ok = await confirm({ title: `Xoá nhóm "${group.name}"?`, message: count ? `${count} khách trong nhóm sẽ về "${NO_GROUP_LABEL}", không bị xoá khỏi danh sách.` : "Nhóm này chưa có khách.", confirmText: "Xoá nhóm", danger: true });
    if (ok && await run(() => check(supabase.from("insight_email_groups").delete().eq("id", group.id)), "Đã xoá nhóm.")) setGroupFilter("all");
  };

  const importFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    let plan;
    try {
      const records = await readAudienceFile(file);
      if (!records.length) throw new Error("Không tìm thấy email hợp lệ trong file.");
      plan = planAudienceImport(records, audience, groups);
    } catch (error) {
      toast.error(error.message);
      return;
    }
    const missing = audience.length - plan.updates.length;
    const ok = await confirm({ title: "Nhập danh sách này?", confirmText: "Nhập",
      message: [`Cập nhật tên, công ty, nhóm của ${plan.updates.length} khách đã có, giữ nguyên trạng thái nhận email.`, `Thêm ${plan.inserts.length} khách mới.`,
        plan.newGroups.length ? `Tạo nhóm mới: ${plan.newGroups.join(", ")}.` : "",
        missing ? `${missing} khách không có trong file vẫn được giữ trong danh sách.` : ""].filter(Boolean).join(" ") });
    if (!ok) return;
    await run(async () => {
      let importGroups = groups;
      if (plan.newGroups.length) {
        await check(supabase.from("insight_email_groups").insert(plan.newGroups.map((name) => ({ name }))));
        importGroups = await loadAudienceGroups(supabase);
      }
      const { updates, inserts } = importRows(plan, importGroups);
      for (const batch of [updates, inserts]) if (batch.length) await check(table().upsert(batch, { onConflict: "email" }));
    }, `Đã cập nhật ${plan.updates.length} khách và thêm ${plan.inserts.length} khách mới.`);
  };

  const exportCsv = () => {
    const names = new Map((groups || []).map((group) => [group.id, group.name]));
    const header = ["email", "display_name", "company_name", "group", "status", "language", "consent_source", "consent_at"];
    const body = audience.map((contact) => header.map((key) => csvEscape(key === "group" ? names.get(contact.group_id) : contact[key])).join(","));
    // Ký hiệu đầu file để Excel mở đúng dấu tiếng Việt.
    const url = URL.createObjectURL(new Blob(["\uFEFF", [header.join(","), ...body].join("\n")], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `facs-khach-nhan-email-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const chosen = audience.filter((contact) => checked.has(contact.id));
  const iconButton = `${btnGhost} w-10 !px-0`;
  return (
    <>
      <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <div className="text-xs font-bold uppercase tracking-[0.18em] text-sunset">Automation &amp; Data</div>
          <h1 className="mt-3 text-3xl font-bold md:text-4xl">Danh sách khách nhận email</h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-ink-2">Danh sách dùng chung cho mọi email gửi khách. Email Insights và Email lịch tháng đều lấy khách và nhóm từ đây.</p>
        </div>
        <div className="flex flex-wrap gap-2 xl:justify-end">
          <label className={`${btnSecondary} cursor-pointer`}><Upload size={16} /> Nhập Excel / CSV<input type="file" accept=".xlsx,.csv,text/csv" className="hidden" disabled={busy || loading} onChange={importFile} /></label>
          <button type="button" className={btnSecondary} disabled={!audience.length} onClick={exportCsv}><Download size={16} /> Xuất CSV</button>
          {groups && <button type="button" className={btnSecondary} aria-expanded={managing} onClick={() => setManaging((open) => !open)}><Tags size={16} /> Quản lý nhóm</button>}
          <button type="button" className={btnPrimary} disabled={loading || busy} onClick={() => setEditing({})}><Plus size={16} /> Thêm khách</button>
        </div>
      </div>

      {loadError && <div role="alert" className="mt-6 rounded-2xl border border-rose-300/20 bg-rose-400/[0.08] px-4 py-3 text-sm text-rose-200">{loadError}</div>}

      {groups && managing && (
        <GroupManager groups={groups} counts={new Map(options.map((option) => [option.key, option.count]))} busy={busy}
          onCreate={(name) => run(() => check(supabase.from("insight_email_groups").insert({ name })), "Đã thêm nhóm.")}
          onRename={(id, name) => run(() => check(supabase.from("insight_email_groups").update({ name }).eq("id", id)), "Đã đổi tên nhóm.")}
          onDelete={deleteGroup} />
      )}

      <section className={`${card} mt-6`}>
        <p className="text-sm text-ink-2"><strong className="text-ink-1">{subscribed}</strong> khách đang nhận email, tổng cộng {audience.length} khách.</p>
        <div className="mt-4 grid gap-3 md:grid-cols-[1fr_auto_auto]">
          <div className="relative"><Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" /><input className={`${input} pl-9`} value={query} aria-label="Tìm khách" placeholder="Tìm email, tên, công ty…" onChange={(event) => { setQuery(event.target.value); setPage(0); }} /></div>
          {groups && (
            <select className={input} value={groupFilter} aria-label="Lọc theo nhóm" onChange={(event) => { setGroupFilter(event.target.value); setPage(0); }}>
              <option value="all">Mọi nhóm</option>
              {options.map((option) => <option key={option.key} value={option.key}>{option.name} ({option.count})</option>)}
            </select>
          )}
          <select className={input} value={status} aria-label="Lọc theo trạng thái" onChange={(event) => { setStatus(event.target.value); setPage(0); }}>
            <option value="all">Mọi trạng thái</option>
            <option value="subscribed">Đang nhận</option>
            <option value="unsubscribed">Đã ngừng nhận</option>
          </select>
        </div>

        <div className="mt-4 flex min-h-10 flex-wrap items-center gap-3 text-sm">
          <label className="flex items-center gap-3 font-semibold text-ink-1"><input type="checkbox" checked={allChecked} disabled={!filtered.length || busy} onChange={(event) => toggle(filtered, event.target.checked)} /> Chọn {filtered.length} khách đang lọc</label>
          {chosen.length > 0 && (
            <>
              <span className="text-ink-3" aria-live="polite">Đã chọn {chosen.length}</span>
              {groups && (
                <select value="" className={`${input} !w-auto`} aria-label="Chuyển khách đã chọn sang nhóm" disabled={busy} onChange={(event) => assign(chosen, event.target.value)}>
                  <option value="" disabled>Chuyển sang nhóm…</option>
                  {groups.map((group) => <option key={group.id} value={group.id}>{group.name}</option>)}
                  <option value={NO_GROUP}>{NO_GROUP_LABEL}</option>
                </select>
              )}
              <button type="button" className={btnDanger} disabled={busy} onClick={() => remove(chosen)}><Trash2 size={16} /> Xoá</button>
              <button type="button" className={btnGhost} onClick={() => setChecked(new Set())}>Bỏ chọn</button>
            </>
          )}
        </div>

        <div className="mt-3 overflow-hidden rounded-2xl border border-white/10">
          {loading ? <div className="flex min-h-48 items-center justify-center"><Loader2 className="animate-spin text-cyan-300" /></div>
            : rows.length === 0 ? <div className="px-6 py-12 text-center text-sm text-ink-3">Chưa có khách phù hợp.</div>
              : (
                <ul className="divide-y divide-white/10">
                  {rows.map((contact) => (
                    <li key={contact.id} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-2 px-4 py-3 lg:grid-cols-[auto_minmax(0,1.1fr)_minmax(0,1fr)_auto]">
                      <input type="checkbox" aria-label={`Chọn ${contact.email}`} checked={checked.has(contact.id)} disabled={busy} onChange={(event) => toggle([contact], event.target.checked)} />
                      <div className="min-w-0"><div className="truncate font-semibold text-ink-1">{contact.email}</div><div className="truncate text-xs text-ink-3">{contact.display_name || "Chưa có tên"}</div></div>
                      <div className="col-start-2 min-w-0 truncate text-sm text-ink-2 lg:col-start-auto">{contact.company_name || "—"}</div>
                      <div className="col-start-2 flex flex-wrap items-center gap-1 lg:col-start-auto">
                        {groups && (
                          <select value={groupKey(contact)} className={`${input} !w-44`} aria-label={`Nhóm của ${contact.email}`} disabled={busy} onChange={(event) => assign([contact], event.target.value)}>
                            <option value={NO_GROUP}>{NO_GROUP_LABEL}</option>
                            {groups.map((group) => <option key={group.id} value={group.id}>{group.name}</option>)}
                          </select>
                        )}
                        <span className={`${badge} w-28 justify-center ${contact.status === "subscribed" ? "bg-emerald-400/10 text-emerald-300" : "bg-amber-300/10 text-amber-200"}`}>{contact.status === "subscribed" ? "Đang nhận" : "Đã ngừng nhận"}</span>
                        <button type="button" className={iconButton} disabled={busy} title="Sửa" aria-label={`Sửa ${contact.email}`} onClick={() => setEditing(contact)}><Pencil size={16} /></button>
                        <button type="button" className={iconButton} disabled={busy} title={contact.status === "subscribed" ? "Ngừng gửi" : "Gửi lại"} aria-label={`${contact.status === "subscribed" ? "Ngừng gửi" : "Gửi lại"} ${contact.email}`} onClick={() => switchStatus(contact)}>{contact.status === "subscribed" ? <UserMinus size={16} /> : <UserRoundCheck size={16} />}</button>
                        <button type="button" className={iconButton} disabled={busy} title="Xoá" aria-label={`Xoá ${contact.email}`} onClick={() => remove([contact])}><Trash2 size={16} /></button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
        </div>
        <EmailPagination count={filtered.length} page={currentPage} pageSize={pageSize} label="khách" busy={loading} onPageChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(0); }} />
      </section>

      {editing && <ContactDialog key={editing.id || "new"} contact={editing} groups={groups} busy={busy} onClose={() => setEditing(null)} onSave={saveContact} />}
    </>
  );
}
