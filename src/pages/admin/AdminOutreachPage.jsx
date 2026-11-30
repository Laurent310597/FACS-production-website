import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  Archive,
  ArchiveRestore,
  Ban,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  FileSpreadsheet,
  History,
  Loader2,
  Mail,
  MessageSquareReply,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Search,
  Send,
  Settings2,
  ShieldCheck,
  ThumbsDown,
  Trash2,
  UploadCloud,
  X,
  XCircle,
} from "lucide-react";
import AdminLayout from "../../components/admin/AdminLayout";
import { useConfirm } from "../../components/admin/ui/confirmContext";
import { useToast } from "../../components/admin/ui/toastContext";
import { SkeletonRows } from "../../components/admin/ui/Skeleton";
import { tableRow } from "../../components/admin/ui/motionPresets";
import {
  OUTREACH_TEMPLATE_URL,
  PAGE_SIZE,
  STATUS_FILTERS,
  countByStatus,
  deleteLeads,
  formatDate,
  formatDateTime,
  importLeads,
  invokeOutreach,
  listBatches,
  listLeads,
  listSends,
  listSuppressions,
  listTemplates,
  readLeadFile,
  statusLabel,
  statusStyle,
} from "../../lib/outreach";
import * as ui from "../../components/admin/ui/styles";

const { card, input, label } = ui;
const ghost = ui.btnSecondary;
const primary = ui.btnPrimary;
const overlay = "fixed inset-0 z-[100] flex items-center justify-center bg-[#020812]/80 p-4 backdrop-blur-md";

const SENDABLE = ["new", "failed"];

export default function AdminOutreachPage() {
  const toast = useToast();
  const [status, setStatus] = useState(null);
  const [templates, setTemplates] = useState([]);
  const [batches, setBatches] = useState([]);
  const [setupMissing, setSetupMissing] = useState(false);
  const [error, setError] = useState("");
  const [modal, setModal] = useState(null); // settings | templates | suppressions | history
  const [preview, setPreview] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  const loadMeta = useCallback(async () => {
    try {
      // status tạo sẵn mẫu mặc định nếu chưa có, nên gọi trước khi đọc danh sách mẫu.
      setStatus(await invokeOutreach("status"));
    } catch (statusError) {
      setError(statusError.message);
    }
    try {
      const [t, b] = await Promise.all([listTemplates(), listBatches()]);
      setTemplates(t);
      setBatches(b);
      setSetupMissing(false);
    } catch (loadError) {
      if (/outreach_|schema cache|does not exist/i.test(loadError.message)) setSetupMissing(true);
      else setError(loadError.message);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadMeta();
  }, [loadMeta]);

  const refreshAll = () => {
    loadMeta();
    setReloadKey((k) => k + 1);
  };
  const notify = (text) => {
    setError("");
    toast.success(text);
  };

  const showPreview = async (payload, title) => {
    setPreview({ loading: true, title });
    try {
      setPreview({ title, ...(await invokeOutreach("preview", payload)) });
    } catch (previewError) {
      setPreview(null);
      setError(previewError.message);
    }
  };

  const activeTemplates = templates.filter((t) => !t.is_archived);

  return (
    <AdminLayout>
      <div>
        <div className="text-xs font-bold uppercase tracking-[0.18em] text-sunset">Sales · Outreach</div>
        <h1 className="mt-3 text-3xl font-bold md:text-4xl">Tiếp cận doanh nghiệp mới thành lập</h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-ink-2">
          Tải lên danh sách doanh nghiệp mới (dữ liệu mua từ nhà cung cấp), chọn doanh nghiệp phù hợp rồi gửi email giới thiệu từ hộp thư chung
          {status?.sender && <> <span className="text-cyan-200">{status.sender}</span></>}. Mỗi doanh nghiệp chỉ nhận <strong>một</strong> email đầu tiên; email luôn có nhãn [QC], thông tin FACS và link từ chối nhận theo NĐ 91/2020.
        </p>
      </div>

      <AnimatePresence>
        {error && (
          <motion.div initial={{ opacity: 0, y: -8, height: 0 }} animate={{ opacity: 1, y: 0, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
            <div className="mt-6 flex items-start justify-between gap-3 rounded-2xl border border-red-300/20 bg-red-400/10 px-5 py-4 text-sm text-red-100">
              <span className="whitespace-pre-line">{error}</span>
              <button type="button" onClick={() => setError("")} className="text-ink-2 hover:text-white" aria-label="Đóng"><X size={16} /></button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {setupMissing && <div className="mt-6 rounded-2xl border border-amber-300/25 bg-amber-300/10 p-4 text-sm text-amber-100">Chưa có bảng outreach_* trên Supabase. Cần chạy migration 20261130090000_facs_outreach.sql và triển khai Edge Function outreach-email.</div>}

      <StatusBar status={status} onOpen={setModal} onRefresh={refreshAll} />

      <ImportCard onImported={(text) => { notify(text); refreshAll(); }} onError={setError} />

      <LeadList
        key={reloadKey}
        status={status}
        templates={activeTemplates}
        batches={batches}
        onNotify={notify}
        onError={setError}
        onAfterSend={loadMeta}
        onPreview={(lead, templateId) => showPreview({ lead_id: lead.id, template_id: templateId }, `Xem trước: ${lead.company_name}`)}
      />

      {modal === "settings" && <SettingsModal onClose={() => setModal(null)} onSaved={() => { notify("Đã lưu cài đặt."); loadMeta(); }} />}
      {modal === "templates" && <TemplatesModal templates={templates} status={status} onClose={() => setModal(null)} onChanged={loadMeta} onNotify={notify} />}
      {modal === "suppressions" && <SuppressionsModal onClose={() => setModal(null)} onNotify={notify} />}
      {modal === "history" && <HistoryModal onClose={() => setModal(null)} />}
      {preview && <PreviewModal preview={preview} onClose={() => setPreview(null)} />}
    </AdminLayout>
  );
}

function StatusRow({ loading, ok, children }) {
  return (
    <div className="flex items-center gap-2">
      {loading ? <Loader2 size={16} className="animate-spin text-ink-2" /> : ok ? <CheckCircle2 size={17} className="text-emerald-300" /> : <AlertTriangle size={17} className="text-amber-300" />}
      <span>{children}</span>
    </div>
  );
}

function StatusBar({ status, onOpen, onRefresh }) {
  return (
    <section className={`${card} mt-7`}>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-2 text-sm">
          <StatusRow loading={!status} ok={status?.connected}>Gửi từ <strong className="text-cyan-200">{status?.sender || "…"}</strong> ({status?.sender_name || "FACS"}) qua Microsoft 365{status && !status.connected && " — chưa cấu hình Microsoft Graph"}</StatusRow>
          <StatusRow loading={!status} ok={status && !status.advertiser_warning}>{!status ? "Đang kiểm tra…" : status.advertiser_warning || "Đã đủ thông tin người quảng cáo cho chân email (NĐ 91/2020)"}</StatusRow>
          <StatusRow loading={!status} ok={status && status.remaining_today > 0}>
            Hôm nay đã gửi <strong>{status?.sent_today ?? "…"}</strong> / {status?.daily_limit ?? "…"} email
            {status && status.remaining_today === 0 && " — đã hết hạn mức hôm nay"}
          </StatusRow>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={ghost} onClick={() => onOpen("templates")}><Mail size={16} /> Mẫu email</button>
          <button type="button" className={ghost} onClick={() => onOpen("settings")}><Settings2 size={16} /> Cài đặt</button>
          <button type="button" className={ghost} onClick={() => onOpen("suppressions")}><Ban size={16} /> Danh sách chặn</button>
          <button type="button" className={ghost} onClick={() => onOpen("history")}><History size={16} /> Lịch sử gửi</button>
          <button type="button" className={ui.btnGhost} onClick={onRefresh} title="Làm mới"><RefreshCw size={16} /></button>
        </div>
      </div>
    </section>
  );
}

// ───────────── Nhập dữ liệu ─────────────

function ImportCard({ onImported, onError }) {
  const [dataSource, setDataSource] = useState("");
  const [file, setFile] = useState(null);
  const [parsed, setParsed] = useState(null); // { rows, errors, unknownHeaders }
  const [progress, setProgress] = useState(null);

  const pick = async (event) => {
    const picked = event.target.files?.[0];
    event.target.value = "";
    if (!picked) return;
    setFile(picked);
    try {
      setParsed(await readLeadFile(picked));
    } catch (readError) {
      setParsed({ rows: [], errors: [readError.message] });
    }
  };

  const stats = useMemo(() => {
    const rows = parsed?.rows || [];
    return {
      total: rows.length,
      invalid: rows.filter((r) => r._errors.length).length,
      business: rows.filter((r) => !r._errors.length && r._kind === "business").length,
      personal: rows.filter((r) => !r._errors.length && r._kind === "personal").length,
      none: rows.filter((r) => !r._errors.length && r._kind === "none").length,
    };
  }, [parsed]);

  const run = async () => {
    if (dataSource.trim().length < 2) return onError("Vui lòng ghi rõ nguồn dữ liệu (tên nhà cung cấp, số hợp đồng/hóa đơn mua dữ liệu) trước khi nhập.");
    setProgress({ done: 0, total: stats.total - stats.invalid });
    try {
      const result = await importLeads({
        rows: parsed.rows,
        fileName: file.name,
        dataSource: dataSource.trim(),
        onProgress: (done, total) => setProgress({ done, total }),
      });
      setParsed(null);
      setFile(null);
      const lines = [`Đã nhập ${result.inserted.toLocaleString("vi-VN")} doanh nghiệp mới.`];
      if (result.duplicates) lines.push(`${result.duplicates.toLocaleString("vi-VN")} dòng bỏ qua vì MST đã có trong hệ thống.`);
      if (result.invalid) lines.push(`${result.invalid} dòng lỗi không nhập.`);
      onImported(lines.join(" "));
    } catch (importError) {
      onError(`Nhập bị dừng giữa chừng: ${importError.message}\nCác phần đã nhập vẫn được giữ; nhập lại cùng file sẽ tự bỏ qua MST đã có.`);
    }
    setProgress(null);
  };

  return (
    <section className={`${card} mt-6`}>
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="text-xl font-semibold">Nhập danh sách doanh nghiệp mới</h2>
          <p className="mt-1 text-sm text-ink-3">Mỗi ngày tải một file. Doanh nghiệp trùng MST với dữ liệu đã có sẽ tự bỏ qua, không ghi đè lịch sử liên hệ.</p>
        </div>
        <a href={OUTREACH_TEMPLATE_URL} download className={ghost}><Download size={16} /> Tải file mẫu Excel</a>
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-[1fr_auto] md:items-end">
        <label className="block">
          <span className={label}>Nguồn dữ liệu * <span className="font-normal text-ink-3">(lưu lại để chứng minh nguồn gốc hợp pháp khi cần)</span></span>
          <input className={input} value={dataSource} maxLength={300} onChange={(e) => setDataSource(e.target.value)} placeholder="Ví dụ: Công ty X – HĐ mua dữ liệu số 12/2026, ngày 30/11/2026" />
        </label>
        <label className={`${ghost} cursor-pointer`}>
          <UploadCloud size={16} /> Chọn file (.xlsx, .csv)
          <input type="file" accept=".xlsx,.csv" className="hidden" onChange={pick} />
        </label>
      </div>
      <p className="mt-2 text-xs text-ink-3">Cột nhận diện tự động: Tên doanh nghiệp, Mã số thuế, Ngày thành lập, Người đại diện, Email, Điện thoại, Địa chỉ, Tỉnh/Thành phố, Ngành nghề. Tối đa 20.000 dòng/file.</p>

      {file && <div className="mt-4 inline-flex items-center gap-2 text-sm text-ink-2"><FileSpreadsheet size={15} /> {file.name}</div>}
      {parsed?.errors?.length > 0 && <div className="mt-3 rounded-xl border border-rose-300/25 bg-rose-400/10 p-3 text-sm text-rose-100">{parsed.errors.join(" ")}</div>}
      {parsed?.unknownHeaders?.length > 0 && <div className="mt-3 text-xs text-ink-3">Cột không dùng: {parsed.unknownHeaders.join(", ")}</div>}

      {parsed?.rows?.length > 0 && (
        <>
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-2">
            <span>{stats.total.toLocaleString("vi-VN")} dòng</span>
            <span className="text-emerald-200">{stats.business.toLocaleString("vi-VN")} email doanh nghiệp</span>
            <span className="text-amber-200">{stats.personal.toLocaleString("vi-VN")} email cá nhân</span>
            <span>{stats.none.toLocaleString("vi-VN")} không có email</span>
            {stats.invalid > 0 && <span className="text-rose-200">{stats.invalid} dòng lỗi (tô đỏ, sẽ bỏ qua)</span>}
          </div>
          <div className="mt-3 max-h-[380px] overflow-auto rounded-2xl border border-white/10">
            <table className="w-full min-w-[980px] text-left text-sm">
              <thead className="sticky top-0 bg-cms-3 text-xs text-ink-2">
                <tr><th className="p-3">Dòng</th><th>Doanh nghiệp / MST</th><th>Ngày TL</th><th>Người đại diện</th><th>Email</th><th>Tỉnh/TP</th><th>Ghi chú</th></tr>
              </thead>
              <tbody>
                {parsed.rows.slice(0, 300).map((r) => (
                  <tr key={r._line} className={`border-t border-white/5 align-top ${r._errors.length ? "bg-rose-500/10" : ""}`}>
                    <td className="p-3 text-ink-3">{r._line}</td>
                    <td className="py-3 pr-3">{r.company_name}<div className="text-xs text-ink-3">{r.tax_code}</div></td>
                    <td className="py-3 pr-3 text-xs">{typeof r.founded_date === "string" && /^\d{4}-/.test(r.founded_date) ? formatDate(r.founded_date) : String(r.founded_date || "")}</td>
                    <td className="py-3 pr-3">{r.representative}</td>
                    <td className="py-3 pr-3 text-xs text-ink-2">{r.email}</td>
                    <td className="py-3 pr-3 text-xs">{r.province}</td>
                    <td className="py-3 pr-3 text-xs">
                      {r._errors.length > 0 && <div className="font-semibold text-rose-200">{r._errors.join(", ")}</div>}
                      {r._flags.length > 0 && <div className="text-ink-3">{r._flags.join(", ")}</div>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {parsed.rows.length > 300 && <div className="mt-2 text-xs text-ink-3">Đang hiện 300 dòng đầu.</div>}
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button type="button" className={primary} disabled={!!progress || stats.total === stats.invalid} onClick={run}>
              {progress ? <Loader2 size={16} className="animate-spin" /> : <UploadCloud size={16} />} Nhập {(stats.total - stats.invalid).toLocaleString("vi-VN")} dòng
            </button>
            <button type="button" className={ghost} disabled={!!progress} onClick={() => { setParsed(null); setFile(null); }}>Hủy</button>
            {progress && <span className="text-sm text-cyan-200">Đang nhập {progress.done.toLocaleString("vi-VN")}/{progress.total.toLocaleString("vi-VN")}…</span>}
          </div>
        </>
      )}
    </section>
  );
}

// ───────────── Danh sách & gửi ─────────────

const chunk = (list, size) => Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, i * size + size));

function LeadList({ status, templates, batches, onNotify, onError, onAfterSend, onPreview }) {
  const askConfirm = useConfirm();
  const [filters, setFilters] = useState({ filter: "todo", emailKind: "business", batchId: "", q: "", foundedFrom: "", foundedTo: "" });
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const [data, setData] = useState({ rows: [], total: 0 });
  const [counts, setCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(new Map()); // id → row (giữ qua các trang)
  const [templateId, setTemplateId] = useState("");
  const [confirm, setConfirm] = useState(null);
  const [progress, setProgress] = useState(null);
  const [busy, setBusy] = useState("");
  const [noteFor, setNoteFor] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [result, c] = await Promise.all([listLeads({ ...filters, page }), countByStatus()]);
      setData(result);
      setCounts(c);
    } catch (loadError) {
      onError(loadError.message);
    }
    setLoading(false);
  }, [filters, page, onError]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  useEffect(() => {
    const t = setTimeout(() => {
      setFilters((f) => (f.q === query ? f : { ...f, q: query }));
      setPage(0);
    }, 350);
    return () => clearTimeout(t);
  }, [query]);

  const effectiveTemplate = templateId || templates[0]?.id || "";
  const setFilter = (patch) => {
    setFilters((f) => ({ ...f, ...patch }));
    setPage(0);
  };

  const canPick = (r) => SENDABLE.includes(r.status) && r.email && (r.email_kind === "business" || (r.email_kind === "personal" && status?.allow_personal_emails));
  const canMark = (r) => ["contacted", "replied", "not_interested", "failed", "skipped"].includes(r.status);
  const pickable = data.rows.filter((r) => canPick(r) || canMark(r));
  const chosen = [...selected.values()];
  const chosenSendable = chosen.filter(canPick);
  const chosenMarkable = chosen.filter(canMark);
  const chosenDeletable = chosen.filter((r) => ["new", "failed", "skipped"].includes(r.status));

  const toggle = (row) => setSelected((map) => {
    const next = new Map(map);
    if (next.has(row.id)) next.delete(row.id);
    else next.set(row.id, row);
    return next;
  });
  const allOnPage = pickable.length > 0 && pickable.every((r) => selected.has(r.id));
  const toggleAll = () => setSelected((map) => {
    const next = new Map(map);
    if (allOnPage) pickable.forEach((r) => next.delete(r.id));
    else pickable.forEach((r) => next.set(r.id, r));
    return next;
  });

  const remaining = status?.remaining_today ?? 0;
  const canSend = status?.connected && !status?.advertiser_warning && effectiveTemplate && remaining > 0;

  const send = async () => {
    const ids = confirm.rows.map((r) => r.id);
    setConfirm(null);
    let sent = 0;
    let skipped = 0;
    let notClaimed = 0;
    const failed = [];
    setProgress({ done: 0, total: ids.length });
    try {
      for (const part of chunk(ids, 10)) {
        const result = await invokeOutreach("send", { ids: part, template_id: effectiveTemplate });
        for (const r of result.results || []) {
          if (r.status === "sent") sent += 1;
          else if (r.status === "skipped") skipped += 1;
          else failed.push(r.error);
        }
        notClaimed += (result.not_claimed || []).length;
        setProgress((p) => ({ ...p, done: p.done + part.length }));
        if (result.remaining_today === 0) break;
      }
    } catch (sendError) {
      failed.push(sendError.message);
    }
    setProgress(null);
    setSelected(new Map());
    const lines = [`Đã gửi ${sent}/${ids.length} email.`];
    if (skipped + notClaimed) lines.push(`${skipped + notClaimed} doanh nghiệp không gửi (email trùng, đã nằm trong danh sách chặn, đã liên hệ, hoặc hết hạn mức hôm nay) — xem cột Trạng thái.`);
    if (failed.length) lines.push(`${failed.length} lỗi: ${[...new Set(failed)].slice(0, 3).join(" | ")}`);
    if (failed.length) onError(lines.join("\n"));
    else onNotify(lines.join(" "));
    onAfterSend();
    load();
  };

  const test = async () => {
    setBusy("test");
    try {
      const first = chosenSendable[0] || chosen[0];
      const result = await invokeOutreach("test", { template_id: effectiveTemplate, lead_id: first?.id });
      onNotify(`Đã gửi bản thử tới ${result.sent_to}${first ? ` (dữ liệu của ${first.company_name})` : " (dữ liệu minh họa)"}.`);
    } catch (testError) {
      onError(testError.message);
    }
    setBusy("");
  };

  const mark = async (newStatus, text) => {
    if (!chosenMarkable.length || !(await askConfirm(`Đánh dấu ${chosenMarkable.length} doanh nghiệp là “${text}”?`))) return;
    setBusy("mark");
    try {
      const result = await invokeOutreach("set_status", { ids: chosenMarkable.map((r) => r.id), status: newStatus });
      setSelected(new Map());
      onNotify(`Đã cập nhật ${result.updated} doanh nghiệp.`);
      load();
    } catch (markError) {
      onError(markError.message);
    }
    setBusy("");
  };

  const remove = async () => {
    if (!chosenDeletable.length || !(await askConfirm({ title: `Xóa ${chosenDeletable.length} doanh nghiệp chưa liên hệ?`, message: "Doanh nghiệp đã gửi email không xóa được (giữ lịch sử).", danger: true }))) return;
    setBusy("delete");
    try {
      await deleteLeads(chosenDeletable.map((r) => r.id));
      setSelected(new Map());
      onNotify(`Đã xóa ${chosenDeletable.length} dòng.`);
      load();
    } catch (deleteError) {
      onError(deleteError.message);
    }
    setBusy("");
  };

  const pages = Math.max(1, Math.ceil(data.total / PAGE_SIZE));

  return (
    <section className={`${card} mt-6`}>
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="text-xl font-semibold">Danh sách doanh nghiệp</h2>
            <p className="mt-1 text-sm text-ink-3">Tick doanh nghiệp muốn gửi (giữ được khi chuyển trang), chọn mẫu email rồi bấm Gửi.</p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {STATUS_FILTERS.map((f) => (
              <button key={f.id} type="button" onClick={() => setFilter({ filter: f.id })}
                className={`rounded-xl px-3 py-2 text-sm font-semibold ${filters.filter === f.id ? "bg-cyan-300/[0.12] text-cyan-100" : "border border-white/10 text-ink-2"}`}>
                {f.label}{counts[f.id] !== undefined && <span className="ml-1.5 text-xs text-ink-3">{counts[f.id].toLocaleString("vi-VN")}</span>}
              </button>
            ))}
          </div>
        </div>
        <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-[1.4fr_1fr_1.2fr_0.8fr_0.8fr]">
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" />
            <input className={`${input} pl-9`} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Tìm tên, MST, email, người đại diện, tỉnh…" />
          </div>
          <select className={input} value={filters.emailKind} onChange={(e) => setFilter({ emailKind: e.target.value })}>
            <option value="business">Email doanh nghiệp</option>
            <option value="personal">Email cá nhân</option>
            <option value="none">Không có email</option>
            <option value="">Mọi loại email</option>
          </select>
          <select className={input} value={filters.batchId} onChange={(e) => setFilter({ batchId: e.target.value })}>
            <option value="">Mọi đợt nhập</option>
            {batches.map((b) => <option key={b.id} value={b.id}>{formatDateTime(b.imported_at)} · {b.file_name} ({b.inserted})</option>)}
          </select>
          <input type="date" className={input} value={filters.foundedFrom} onChange={(e) => setFilter({ foundedFrom: e.target.value })} title="Thành lập từ ngày" />
          <input type="date" className={input} value={filters.foundedTo} onChange={(e) => setFilter({ foundedTo: e.target.value })} title="Thành lập đến ngày" />
        </div>
        {filters.emailKind === "personal" && !status?.allow_personal_emails && (
          <div className="rounded-xl border border-amber-300/20 bg-amber-300/[0.07] p-3 text-xs text-amber-100">Email cá nhân (Gmail, Yahoo…) là dữ liệu cá nhân theo Luật Bảo vệ dữ liệu cá nhân 2025 nên đang bị chặn gửi. Có thể bật trong Cài đặt nếu đã có cơ sở pháp lý.</div>
        )}
      </div>

      {loading && !data.rows.length ? (
        <div className="mt-6"><SkeletonRows rows={5} /></div>
      ) : !data.rows.length ? (
        <div className="mt-6 rounded-2xl border border-dashed border-white/10 p-8 text-center text-sm text-ink-3">Không có doanh nghiệp nào phù hợp bộ lọc.</div>
      ) : (
        <div className="mt-5 overflow-x-auto rounded-2xl border border-white/10">
          <table className="w-full min-w-[1080px] text-left text-sm">
            <thead className="bg-cms-1 text-xs text-ink-2">
              <tr>
                <th className="w-10 p-3">{pickable.length > 0 && <input type="checkbox" className="accent-cyan-300" checked={allOnPage} onChange={toggleAll} aria-label="Chọn cả trang" />}</th>
                <th>Doanh nghiệp / MST</th>
                <th>Ngày TL</th>
                <th>Người đại diện</th>
                <th>Email / ĐT</th>
                <th>Tỉnh/TP · Ngành</th>
                <th>Trạng thái</th>
                <th className="pr-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              <AnimatePresence initial={false}>
                {data.rows.map((r) => (
                  <motion.tr key={r.id} {...tableRow} className="border-t border-white/5 align-top">
                    <td className="p-3">{(canPick(r) || canMark(r)) && <input type="checkbox" className="accent-cyan-300" checked={selected.has(r.id)} onChange={() => toggle(r)} aria-label="Chọn" />}</td>
                    <td className="max-w-[300px] py-3 pr-3">
                      <div className="font-semibold">{r.company_name}</div>
                      <div className="text-xs text-ink-3">{r.tax_code ? `MST ${r.tax_code}` : "Không có MST"}</div>
                      {r.notes && <div className="mt-1 text-xs text-ink-2">Ghi chú: {r.notes}</div>}
                    </td>
                    <td className="py-3 pr-3 text-xs">{formatDate(r.founded_date)}</td>
                    <td className="py-3 pr-3">{r.representative || "—"}</td>
                    <td className="py-3 pr-3 text-xs">
                      <div className={r.email_kind === "personal" ? "text-amber-200" : "text-ink-1"}>{r.email || <span className="text-ink-3">không có email</span>}</div>
                      {r.email_kind === "personal" && <div className="text-ink-3">email cá nhân</div>}
                      {r.phone && <div className="text-ink-3">{r.phone}</div>}
                    </td>
                    <td className="max-w-[220px] py-3 pr-3 text-xs text-ink-2">{r.province || "—"}{r.industry && <div className="line-clamp-2 text-ink-3">{r.industry}</div>}</td>
                    <td className="py-3 pr-3">
                      <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${statusStyle[r.status]}`}>{statusLabel[r.status]}</span>
                      {r.contacted_at && <div className="mt-1 text-xs text-ink-3">{formatDateTime(r.contacted_at)}</div>}
                      {r.last_error && <div className="mt-1 max-w-[220px] text-xs text-rose-200">{r.last_error}</div>}
                    </td>
                    <td className="py-3 pr-3">
                      <div className="flex justify-end gap-3 text-ink-2">
                        {r.email && <button type="button" className="hover:text-cyan-200" onClick={() => onPreview(r, r.last_template_id || effectiveTemplate)} title="Xem trước email"><Eye size={16} /></button>}
                        <button type="button" className="hover:text-cyan-200" onClick={() => setNoteFor(r)} title="Ghi chú"><Pencil size={16} /></button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </AnimatePresence>
            </tbody>
          </table>
        </div>
      )}

      <div className="mt-3 flex items-center justify-between text-sm text-ink-3">
        <span>{data.total.toLocaleString("vi-VN")} doanh nghiệp · trang {page + 1}/{pages}</span>
        <div className="flex gap-2">
          <button type="button" className={ui.btnGhost} disabled={page === 0 || loading} onClick={() => setPage((p) => p - 1)}><ChevronLeft size={16} /></button>
          <button type="button" className={ui.btnGhost} disabled={page + 1 >= pages || loading} onClick={() => setPage((p) => p + 1)}><ChevronRight size={16} /></button>
        </div>
      </div>

      <div className="mt-4 rounded-2xl bg-white/[0.03] p-4 ring-1 ring-inset ring-white/[0.05]">
        <div className="flex flex-wrap items-end gap-3">
          <label className="block min-w-[260px] flex-1">
            <span className={label}>Mẫu email</span>
            <select className={input} value={effectiveTemplate} onChange={(e) => setTemplateId(e.target.value)}>
              {!templates.length && <option value="">Chưa có mẫu — mở “Mẫu email” để tạo</option>}
              {templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </label>
          <button type="button" className={primary} disabled={!chosenSendable.length || !canSend || !!progress} onClick={() => setConfirm({ rows: chosenSendable })}>
            <Send size={16} /> Gửi {chosenSendable.length || ""} email
          </button>
          <button type="button" className={ghost} disabled={!status?.connected || !effectiveTemplate || busy === "test"} onClick={test}>
            {busy === "test" ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />} Gửi thử tới {status?.test_recipient || "…"}
          </button>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          <span className="mr-1 text-ink-3">Đã chọn {chosen.length}{chosen.length > 0 && ` (gửi được ${chosenSendable.length})`}</span>
          <button type="button" className={ui.btnGhost} disabled={!chosenMarkable.length || busy === "mark"} onClick={() => mark("replied", "Đã phản hồi")}><MessageSquareReply size={15} /> Đã phản hồi</button>
          <button type="button" className={ui.btnGhost} disabled={!chosenMarkable.length || busy === "mark"} onClick={() => mark("not_interested", "Không quan tâm")}><ThumbsDown size={15} /> Không quan tâm</button>
          <button type="button" className={ui.btnGhost} disabled={!chosenMarkable.length || busy === "mark"} onClick={() => mark("bounced", "Email không tồn tại")}><XCircle size={15} /> Email không tồn tại</button>
          <button type="button" className={ui.btnGhost} disabled={!chosenDeletable.length || busy === "delete"} onClick={remove}><Trash2 size={15} /> Xóa</button>
          {chosen.length > 0 && <button type="button" className={ui.btnGhost} onClick={() => setSelected(new Map())}>Bỏ chọn</button>}
        </div>
        {status && status.remaining_today < chosenSendable.length && chosenSendable.length > 0 && (
          <div className="mt-2 text-xs text-amber-200">Hôm nay chỉ còn gửi được {status.remaining_today} email; phần còn lại giữ nguyên “Chưa liên hệ” để gửi ngày mai.</div>
        )}
        {progress && <div className="mt-2 inline-flex items-center gap-2 text-sm text-cyan-200"><Loader2 size={16} className="animate-spin" /> Đang gửi {progress.done}/{progress.total}… (mỗi email cách nhau ~2 giây, đừng đóng trang)</div>}
      </div>

      {confirm && (
        <div className={overlay} role="dialog" aria-modal="true">
          <div className="w-full max-w-lg rounded-[20px] border border-cyan-200/20 bg-cms-3 p-6">
            <h3 className="text-xl font-bold">Gửi {confirm.rows.length} email giới thiệu?</h3>
            <p className="mt-3 text-sm leading-relaxed text-ink-2">
              Gửi từ <strong className="text-cyan-200">{status?.sender}</strong> bằng mẫu “{templates.find((t) => t.id === effectiveTemplate)?.name}”. Mỗi doanh nghiệp chỉ nhận một lần; không thể thu hồi sau khi gửi.
              {status && confirm.rows.length > status.remaining_today && <> Hạn mức còn lại hôm nay: <strong>{status.remaining_today}</strong>.</>}
            </p>
            <ul className="mt-3 max-h-40 overflow-auto text-xs text-ink-2">
              {confirm.rows.slice(0, 20).map((r) => <li key={r.id}>• {r.company_name} — {r.email}</li>)}
              {confirm.rows.length > 20 && <li>… và {confirm.rows.length - 20} doanh nghiệp khác</li>}
            </ul>
            <div className="mt-6 flex justify-end gap-3">
              <button type="button" className={ghost} onClick={() => setConfirm(null)}>Hủy</button>
              <button type="button" className={primary} onClick={send}><Send size={16} /> Xác nhận gửi</button>
            </div>
          </div>
        </div>
      )}
      {noteFor && <NoteModal lead={noteFor} onClose={() => setNoteFor(null)} onSaved={() => { setNoteFor(null); load(); }} onError={onError} />}
    </section>
  );
}

function NoteModal({ lead, onClose, onSaved, onError }) {
  const [notes, setNotes] = useState(lead.notes || "");
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    try {
      await invokeOutreach("save_note", { id: lead.id, notes });
      onSaved();
    } catch (saveError) {
      onError(saveError.message);
      setBusy(false);
    }
  };
  return (
    <div className={overlay} role="dialog" aria-modal="true">
      <div className="w-full max-w-lg rounded-[20px] border border-cyan-200/20 bg-cms-3 p-6">
        <div className="flex items-center justify-between"><h3 className="text-lg font-bold">Ghi chú · {lead.company_name}</h3><button type="button" onClick={onClose} className="text-ink-2"><X size={19} /></button></div>
        <textarea className={`${input} mt-4 min-h-[140px]!`} value={notes} maxLength={4000} onChange={(e) => setNotes(e.target.value)} placeholder="Ví dụ: Đã gọi điện 02/12, hẹn gặp tuần sau" />
        <div className="mt-4 flex justify-end gap-3">
          <button type="button" className={ghost} onClick={onClose}>Hủy</button>
          <button type="button" className={primary} onClick={save} disabled={busy}>{busy ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />} Lưu</button>
        </div>
      </div>
    </div>
  );
}

// ───────────── Cài đặt ─────────────

function SettingsModal({ onClose, onSaved }) {
  const [settings, setSettings] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    invokeOutreach("get_settings").then((data) => setSettings(data.settings)).catch((loadError) => setError(loadError.message));
  }, []);

  const set = (key, value) => setSettings((s) => ({ ...s, [key]: value }));
  const save = async () => {
    setBusy(true);
    setError("");
    try {
      await invokeOutreach("save_settings", { settings: { ...settings, daily_limit: Number(settings.daily_limit) } });
      onSaved();
      onClose();
    } catch (saveError) {
      setError(saveError.message);
    }
    setBusy(false);
  };

  const fields = [
    ["advertiser_name", "Tên công ty (người quảng cáo) *"],
    ["advertiser_address", "Địa chỉ *"],
    ["advertiser_phone", "Điện thoại *"],
    ["advertiser_website", "Website *"],
    ["sender_name", "Tên hiển thị người gửi *"],
  ];

  return (
    <div className={overlay} role="dialog" aria-modal="true">
      <div className="max-h-[94vh] w-full max-w-2xl overflow-y-auto rounded-[20px] border border-cyan-200/20 bg-cms-3 p-6">
        <div className="flex items-start justify-between">
          <h2 className="text-2xl font-bold">Cài đặt Outreach</h2>
          <button type="button" onClick={onClose} className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 text-ink-2"><X size={19} /></button>
        </div>
        {error && <div className="mt-4 rounded-xl border border-rose-300/25 bg-rose-400/10 p-3 text-sm text-rose-100">{error}</div>}
        {!settings ? <div className="mt-6"><SkeletonRows rows={5} /></div> : (
          <div className="mt-5 space-y-4">
            <p className="text-xs leading-relaxed text-ink-3">Thông tin người quảng cáo hiện ở chân mọi email (bắt buộc theo Điều 19 NĐ 91/2020). Thiếu thì hệ thống chặn gửi.</p>
            <div className="grid gap-3 md:grid-cols-2">
              {fields.map(([key, text]) => (
                <label key={key} className={`block ${key === "advertiser_address" ? "md:col-span-2" : ""}`}>
                  <span className={label}>{text}</span>
                  <input className={input} value={settings[key] || ""} onChange={(e) => set(key, e.target.value)} />
                </label>
              ))}
              <label className="block">
                <span className={label}>Tối đa email mỗi ngày (1–500)</span>
                <input type="number" min={1} max={500} className={input} value={settings.daily_limit} onChange={(e) => set("daily_limit", e.target.value)} />
              </label>
            </div>
            <p className="text-xs text-ink-3">Gợi ý: bắt đầu 30–50 email/ngày trong 2 tuần đầu để hộp thư không bị đánh dấu spam, sau đó tăng dần.</p>
            <label className="flex items-start gap-3 rounded-xl border border-amber-300/20 bg-amber-300/[0.06] p-3 text-sm">
              <input type="checkbox" className="mt-1 accent-amber-300" checked={settings.allow_personal_emails} onChange={(e) => set("allow_personal_emails", e.target.checked)} />
              <span>
                Cho phép gửi tới email cá nhân (Gmail, Yahoo, Outlook…)
                <span className="mt-1 block text-xs text-ink-3">Mặc định tắt. Email cá nhân của người đại diện là dữ liệu cá nhân theo Luật Bảo vệ dữ liệu cá nhân 2025 — chỉ bật khi đã có tư vấn pháp lý.</span>
              </span>
            </label>
          </div>
        )}
        <div className="mt-6 flex justify-end gap-3 border-t border-white/10 pt-5">
          <button type="button" className={ghost} onClick={onClose}>Đóng</button>
          <button type="button" className={primary} onClick={save} disabled={!settings || busy}>{busy ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />} Lưu</button>
        </div>
      </div>
    </div>
  );
}

// ───────────── Mẫu email ─────────────

const emptyTemplate = { name: "", subject: "[QC] ", body_vi: "", body_en: "" };

function TemplatesModal({ templates, status, onClose, onChanged, onNotify }) {
  const [editingId, setEditingId] = useState(templates.find((t) => !t.is_archived)?.id || null);
  const [form, setForm] = useState(() => templates.find((t) => t.id === editingId) || emptyTemplate);
  const [previewHtml, setPreviewHtml] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");

  const open = (t) => {
    setEditingId(t?.id || null);
    setForm(t ? { name: t.name, subject: t.subject, body_vi: t.body_vi, body_en: t.body_en } : emptyTemplate);
    setPreviewHtml("");
    setError("");
  };
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const draft = { name: form.name, subject: form.subject, body_vi: form.body_vi, body_en: form.body_en };

  const run = async (kind, fn) => {
    setBusy(kind);
    setError("");
    try {
      await fn();
    } catch (runError) {
      setError(runError.message);
    }
    setBusy("");
  };

  const save = () => run("save", async () => {
    const result = await invokeOutreach("save_template", { id: editingId, template: draft });
    setEditingId(result.template.id);
    setForm(result.template);
    onNotify("Đã lưu mẫu email.");
    onChanged();
  });
  const preview = () => run("preview", async () => setPreviewHtml((await invokeOutreach("preview", { template: draft })).html));
  const test = () => run("test", async () => {
    const result = await invokeOutreach("test", { template: draft });
    onNotify(`Đã gửi bản thử tới ${result.sent_to}.`);
  });
  const archive = (t) => run("archive", async () => {
    await invokeOutreach("archive_template", { id: t.id, archived: !t.is_archived });
    onChanged();
  });

  return (
    <div className={overlay} role="dialog" aria-modal="true">
      <div className="max-h-[94vh] w-full max-w-7xl overflow-y-auto rounded-[20px] border border-cyan-200/20 bg-cms-3 p-5 md:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-[0.18em] text-sunset">{status?.sender}</div>
            <h2 className="mt-2 text-2xl font-bold">Mẫu email giới thiệu</h2>
          </div>
          <button type="button" onClick={onClose} className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 text-ink-2"><X size={19} /></button>
        </div>
        {error && <div className="mt-4 rounded-xl border border-rose-300/25 bg-rose-400/10 p-3 text-sm text-rose-100">{error}</div>}
        <div className="mt-5 grid gap-6 xl:grid-cols-[220px_1fr_1fr]">
          <div className="space-y-1.5">
            {templates.map((t) => (
              <div key={t.id} className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm ${editingId === t.id ? "bg-cyan-300/[0.12] text-cyan-100" : "text-ink-2 hover:bg-white/[0.04]"} ${t.is_archived ? "opacity-50" : ""}`}>
                <button type="button" className="flex-1 text-left" onClick={() => open(t)}>{t.name}</button>
                <button type="button" title={t.is_archived ? "Dùng lại" : "Lưu trữ"} onClick={() => archive(t)} className="text-ink-3 hover:text-ink-1">{t.is_archived ? <ArchiveRestore size={14} /> : <Archive size={14} />}</button>
              </div>
            ))}
            <button type="button" className={`${ui.btnGhost} w-full justify-start`} onClick={() => open(null)}><Plus size={15} /> Mẫu mới</button>
          </div>
          <div className="space-y-4">
            <label className="block"><span className={label}>Tên mẫu (chỉ nội bộ thấy)</span><input className={input} value={form.name} maxLength={120} onChange={(e) => set("name", e.target.value)} /></label>
            <label className="block">
              <span className={label}>Tiêu đề email</span>
              <input className={input} value={form.subject} maxLength={290} onChange={(e) => set("subject", e.target.value)} />
              <span className="mt-1 block text-xs text-ink-3">Phải bắt đầu bằng [QC] hoặc [AD] (NĐ 91/2020) — thiếu thì hệ thống tự thêm [QC].</span>
            </label>
            <label className="block"><span className={label}>Nội dung tiếng Việt</span><textarea className={`${input} min-h-[260px]! leading-relaxed`} value={form.body_vi} onChange={(e) => set("body_vi", e.target.value)} /></label>
            <label className="block"><span className={label}>English content (không bắt buộc)</span><textarea className={`${input} min-h-[160px]! leading-relaxed`} value={form.body_en} onChange={(e) => set("body_en", e.target.value)} /></label>
            <p className="text-xs leading-relaxed text-ink-3">
              Biến: <code>{"{{company_name}}"}</code> <code>{"{{representative}}"}</code> (“Anh/Chị Nguyễn Văn A”, thiếu thì “Ban Giám đốc”) <code>{"{{representative_raw}}"}</code> <code>{"{{tax_code}}"}</code> <code>{"{{founded_date}}"}</code> <code>{"{{province}}"}</code> <code>{"{{industry}}"}</code>.
              Chữ ký FACS, thông tin công ty và link từ chối nhận được hệ thống tự thêm. Cách đoạn bằng một dòng trống; địa chỉ web (https://…) và email gõ trong nội dung tự thành link bấm được.
            </p>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={primary} onClick={save} disabled={busy === "save"}>{busy === "save" ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />} {editingId ? "Lưu thay đổi" : "Tạo mẫu"}</button>
              <button type="button" className={ghost} onClick={preview} disabled={busy === "preview"}>{busy === "preview" ? <Loader2 size={16} className="animate-spin" /> : <Eye size={16} />} Xem trước</button>
              <button type="button" className={ghost} onClick={test} disabled={!status?.connected || busy === "test"}>{busy === "test" ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />} Gửi thử tới {status?.test_recipient}</button>
            </div>
          </div>
          <div>
            {previewHtml
              ? <iframe title="Xem trước email" sandbox="" srcDoc={previewHtml} className="h-[72vh] w-full rounded-2xl border border-white/10 bg-white" />
              : <div className="flex h-[300px] items-center justify-center rounded-2xl border border-dashed border-white/10 text-sm text-ink-3">Bấm “Xem trước” (dữ liệu minh họa).</div>}
          </div>
        </div>
      </div>
    </div>
  );
}

// ───────────── Danh sách chặn ─────────────

const reasonLabel = { unsubscribed: "Khách từ chối nhận", bounced: "Email không tồn tại", manual: "FACS tự chặn" };

function SuppressionsModal({ onClose, onNotify }) {
  const [rows, setRows] = useState(null);
  const [q, setQ] = useState("");
  const [emails, setEmails] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => listSuppressions(q).then(setRows).catch((e) => setError(e.message)), [q]);
  useEffect(() => {
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
  }, [load]);

  const add = async () => {
    setBusy(true);
    setError("");
    try {
      const result = await invokeOutreach("add_suppressions", { emails });
      setEmails("");
      onNotify(`Đã chặn ${result.added} email.`);
      load();
    } catch (addError) {
      setError(addError.message);
    }
    setBusy(false);
  };
  const removeOne = async (email) => {
    try {
      await invokeOutreach("remove_suppression", { email });
      load();
    } catch (removeError) {
      setError(removeError.message);
    }
  };

  return (
    <div className={overlay} role="dialog" aria-modal="true">
      <div className="max-h-[94vh] w-full max-w-3xl overflow-y-auto rounded-[20px] border border-cyan-200/20 bg-cms-3 p-6">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-2xl font-bold">Danh sách chặn</h2>
            <p className="mt-1 text-sm text-ink-3">Không bao giờ gửi tới các email này. Khách bấm từ chối nhận sẽ tự vào đây.</p>
          </div>
          <button type="button" onClick={onClose} className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 text-ink-2"><X size={19} /></button>
        </div>
        {error && <div className="mt-4 rounded-xl border border-rose-300/25 bg-rose-400/10 p-3 text-sm text-rose-100">{error}</div>}
        <div className="mt-5 rounded-2xl bg-white/[0.03] p-4 ring-1 ring-inset ring-white/[0.05]">
          <span className={label}>Thêm email cần chặn (khách hàng hiện tại, đối tác, đối thủ…) — mỗi dòng hoặc ngăn bằng dấu ;</span>
          <textarea className={`${input} min-h-[80px]!`} value={emails} onChange={(e) => setEmails(e.target.value)} placeholder="ketoan@khachhang-hien-tai.vn" />
          <button type="button" className={`${primary} mt-3`} disabled={!emails.trim() || busy} onClick={add}>{busy ? <Loader2 size={16} className="animate-spin" /> : <ShieldCheck size={16} />} Chặn</button>
        </div>
        <div className="relative mt-5">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" />
          <input className={`${input} pl-9`} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm email…" />
        </div>
        {!rows ? <div className="mt-4"><SkeletonRows rows={4} /></div> : !rows.length ? (
          <div className="mt-4 text-center text-sm text-ink-3">Chưa có email nào.</div>
        ) : (
          <table className="mt-4 w-full text-left text-sm">
            <tbody>
              {rows.map((r) => (
                <tr key={r.email} className="border-t border-white/5">
                  <td className="py-2 pr-3">{r.email}</td>
                  <td className="py-2 pr-3 text-xs text-ink-2">{reasonLabel[r.reason]}</td>
                  <td className="py-2 pr-3 text-xs text-ink-3">{formatDateTime(r.created_at)}</td>
                  <td className="py-2 text-right">{r.reason === "manual" && <button type="button" className="text-ink-3 hover:text-rose-200" onClick={() => removeOne(r.email)} title="Bỏ chặn"><X size={15} /></button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

// ───────────── Lịch sử gửi ─────────────

const deliveryLabel = { send: "Gửi", test: "Thử", unsubscribe_confirm: "Xác nhận hủy" };

function HistoryModal({ onClose }) {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    listSends().then(setRows).catch((e) => setError(e.message));
  }, []);
  return (
    <div className={overlay} role="dialog" aria-modal="true">
      <div className="max-h-[94vh] w-full max-w-5xl overflow-y-auto rounded-[20px] border border-cyan-200/20 bg-cms-3 p-6">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-2xl font-bold">Lịch sử gửi (200 email gần nhất)</h2>
            <p className="mt-1 text-sm text-ink-3">Bản đầy đủ nằm trong Sent Items của hộp thư gửi.</p>
          </div>
          <button type="button" onClick={onClose} className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 text-ink-2"><X size={19} /></button>
        </div>
        {error && <div className="mt-4 rounded-xl border border-rose-300/25 bg-rose-400/10 p-3 text-sm text-rose-100">{error}</div>}
        {!rows ? <div className="mt-4"><SkeletonRows rows={6} /></div> : !rows.length ? <div className="mt-6 text-center text-sm text-ink-3">Chưa gửi email nào.</div> : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="text-xs text-ink-2"><tr><th className="py-2">Thời gian</th><th>Loại</th><th>Doanh nghiệp / Email</th><th>Mẫu · Tiêu đề</th><th>Kết quả</th></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="border-t border-white/5 align-top">
                    <td className="py-2 pr-3 text-xs">{formatDateTime(r.created_at)}</td>
                    <td className="py-2 pr-3 text-xs">{deliveryLabel[r.delivery_type]}</td>
                    <td className="py-2 pr-3">{r.outreach_leads?.company_name || "—"}<div className="text-xs text-ink-3">{r.to_email}</div></td>
                    <td className="max-w-[300px] py-2 pr-3 text-xs">{r.outreach_templates?.name && <div className="text-ink-2">{r.outreach_templates.name}</div>}<div className="text-ink-3">{r.subject}</div></td>
                    <td className="py-2 text-xs">{r.status === "sent" ? <span className="text-emerald-200">Đã gửi</span> : <span className="text-rose-200">{r.error_message || "Lỗi"}</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function PreviewModal({ preview, onClose }) {
  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-[#020812]/80 p-4 backdrop-blur-md" role="dialog" aria-modal="true">
      <div className="flex max-h-[94vh] w-full max-w-3xl flex-col rounded-[20px] border border-cyan-200/20 bg-cms-3 p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold">{preview.title}</h3>
            {preview.to && <div className="mt-1 text-sm text-ink-2"><span className="text-ink-3">Tới:</span> {preview.to}</div>}
            {preview.subject && <div className="mt-1 text-sm text-ink-2"><span className="text-ink-3">Tiêu đề:</span> {preview.subject}</div>}
            {preview.advertiser_warning && <div className="mt-1 text-xs text-amber-200">{preview.advertiser_warning}</div>}
          </div>
          <button type="button" onClick={onClose} className="text-ink-2"><X size={19} /></button>
        </div>
        {preview.loading
          ? <div className="mt-6 flex items-center gap-2 text-sm text-ink-2"><Loader2 size={16} className="animate-spin" /> Đang dựng email…</div>
          : <iframe title="Xem trước email" sandbox="" srcDoc={preview.html} className="mt-4 h-[75vh] w-full rounded-2xl bg-white" />}
      </div>
    </div>
  );
}

