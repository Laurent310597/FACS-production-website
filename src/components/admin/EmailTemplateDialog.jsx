import { useEffect, useMemo, useRef, useState } from "react";
import { Loader2, RotateCcw, Save, X } from "lucide-react";
import { invalidVariables } from "../../lib/cmsEmailTemplates";
import { btnGhost, btnPrimary, btnSecondary, input, label } from "./ui/styles";

/** Xem trước và chỉnh một mẫu email. `template` null: mẫu chỉ xem (nội dung do hệ thống dựng hoàn toàn). */
export default function EmailTemplateDialog({ entry, template, canSave, busy, error, onSave, onReset, onClose }) {
  const [draft, setDraft] = useState(template);
  const [tab, setTab] = useState("preview");
  const closeRef = useRef(null);

  const email = useMemo(() => entry.build(draft, window.location.origin), [entry, draft]);
  const unknown = draft ? invalidVariables(entry, draft) : [];
  const incomplete = draft && ["subject", "body_vi", "body_en"].some((field) => !draft[field].trim());
  const changed = draft && ["subject", "body_vi", "body_en"].some((field) => draft[field] !== template[field]);

  useEffect(() => { closeRef.current?.focus(); }, []);

  // Esc chỉ đóng khi chưa sửa gì và không có hộp xác nhận nào đang mở phía trên.
  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape" && !changed && !document.querySelector('[role="alertdialog"]')) onClose();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [changed, onClose]);

  const set = (field) => (event) => setDraft((current) => ({ ...current, [field]: event.target.value }));
  const tabClass = (active) => `rounded-xl px-4 py-2 text-sm font-semibold ${active ? "bg-cyan-300/[0.12] text-cyan-100" : "border border-white/10 text-ink-2"}`;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#020812]/80 p-3 backdrop-blur-md md:p-4" role="dialog" aria-modal="true" aria-labelledby="email-template-title">
      <div className="flex max-h-[94vh] w-full max-w-5xl flex-col rounded-[20px] border border-cyan-200/20 bg-cms-3 shadow-2xl">
        <div className="flex items-start justify-between gap-4 p-5 md:px-7 md:pt-6">
          <div><h2 id="email-template-title" className="text-2xl font-bold">{entry.name}</h2><p className="mt-1 text-sm text-ink-3">Từ {entry.sender} đến {entry.receiver.charAt(0).toLowerCase() + entry.receiver.slice(1)}</p></div>
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Đóng" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 text-ink-2"><X size={19} /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-5 md:px-7">
          {draft && <div className="mb-5 flex gap-2">
            <button type="button" aria-pressed={tab === "preview"} onClick={() => setTab("preview")} className={tabClass(tab === "preview")}>Xem trước</button>
            <button type="button" aria-pressed={tab === "edit"} onClick={() => setTab("edit")} className={tabClass(tab === "edit")}>Chỉnh sửa</button>
          </div>}
          {tab === "preview" || !draft ? (
            <>
              <p className="text-sm text-ink-2"><span className="text-ink-3">Tiêu đề: </span><strong className="text-ink-1">{email.subject}</strong></p>
              <div className="mt-4 overflow-hidden rounded-2xl bg-[#eef1f4]"><iframe title={`Xem trước: ${entry.name}`} sandbox="" srcDoc={email.html} className="block h-[56vh] min-h-80 w-full border-0" /></div>
              <p className="mt-3 text-xs text-ink-3">Bố cục đúng như email thật; tên người, bài viết và mốc pháp lý là dữ liệu minh hoạ.</p>
            </>
          ) : (
            <div className="grid gap-5">
              <label className="block"><span className={label}>Tiêu đề email</span><input value={draft.subject} maxLength={300} onChange={set("subject")} className={input} /></label>
              <div className="grid gap-5 lg:grid-cols-2">
                <label className="block"><span className={label}>{entry.rich ? "Lời dẫn tiếng Việt" : "Nội dung tiếng Việt"}</span><textarea value={draft.body_vi} maxLength={12000} rows="11" onChange={set("body_vi")} className={`${input} resize-y leading-relaxed`} /></label>
                <label className="block"><span className={label}>{entry.rich ? "Lời dẫn tiếng Anh" : "Nội dung tiếng Anh"}</span><textarea value={draft.body_en} maxLength={12000} rows="11" onChange={set("body_en")} className={`${input} resize-y leading-relaxed`} /></label>
              </div>
              <div className="text-xs leading-relaxed text-ink-3">
                <p>Biến có thể dùng, hệ thống tự thay bằng dữ liệu thật:</p>
                <ul className="mt-2 grid gap-1 sm:grid-cols-2">{entry.variables.map((variable) => <li key={variable.name}><code className="text-ink-1">{`{{${variable.name}}}`}</code> {variable.note}</li>)}</ul>
                <p className="mt-2">{entry.rich ? "Để trống một dòng để tách đoạn; đặt chữ giữa hai cặp dấu ** để in đậm. Phần nội dung tự động, nút và chữ ký do hệ thống thêm." : "Chữ ký FACS và thông tin hộp thư do hệ thống thêm."}</p>
              </div>
              {entry.warning && <p className="rounded-2xl border border-amber-300/20 bg-amber-300/[0.06] px-4 py-3 text-sm text-amber-200">{entry.warning}</p>}
            </div>
          )}
          {unknown.length > 0 && <p role="alert" className="mt-4 text-sm text-red-200">Biến không hợp lệ: {unknown.map((name) => `{{${name}}}`).join(", ")}. Hãy sửa lại trước khi lưu.</p>}
          {error && <p role="alert" className="mt-4 text-sm text-red-200">{error}</p>}
        </div>
        {draft && <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 px-5 py-4 md:px-7">
          {canSave ? <button type="button" disabled={!template.is_custom || Boolean(busy)} onClick={onReset} className={btnGhost}><RotateCcw size={16} /> Khôi phục mặc định</button>
            : <p className="max-w-md text-xs leading-relaxed text-ink-3">Mẫu này đang xem được; phần lưu chỉnh sửa sẽ mở sau khi máy chủ email được cập nhật.</p>}
          <div className="ml-auto flex gap-3">
            <button type="button" onClick={onClose} className={btnSecondary}>Đóng</button>
            <button type="button" disabled={!canSave || !changed || incomplete || unknown.length > 0 || Boolean(busy)} onClick={() => onSave(draft)} className={btnPrimary}>{busy === "save" ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />} Lưu mẫu</button>
          </div>
        </div>}
      </div>
    </div>
  );
}
