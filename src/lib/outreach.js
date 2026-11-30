import { supabase } from "./supabaseClient";

// CMS > Sales > Tiếp cận DN mới. Đọc dữ liệu trực tiếp từ Supabase (chỉ đọc); nhập, gửi, đổi trạng thái đều qua Edge Function outreach-email.

export const OUTREACH_TEMPLATE_URL = "/templates/facs-outreach-dn-moi-mau.xlsx";
const CHUNK = 500;
export const PAGE_SIZE = 100;

export const statusLabel = {
  new: "Chưa liên hệ",
  sending: "Đang gửi",
  contacted: "Đã gửi email",
  failed: "Lỗi gửi",
  skipped: "Bỏ qua",
  replied: "Đã phản hồi",
  not_interested: "Không quan tâm",
  unsubscribed: "Từ chối nhận",
  bounced: "Email không tồn tại",
};

export const statusStyle = {
  new: "bg-slate-400/15 text-ink-1",
  sending: "bg-amber-300/15 text-amber-200",
  contacted: "bg-cyan-300/15 text-cyan-100",
  failed: "bg-rose-400/15 text-rose-200",
  skipped: "bg-slate-500/15 text-ink-3",
  replied: "bg-emerald-300/15 text-emerald-200",
  not_interested: "bg-slate-500/15 text-ink-2",
  unsubscribed: "bg-rose-500/10 text-rose-200",
  bounced: "bg-rose-500/10 text-rose-200",
};

/** Nhóm lọc trên danh sách. */
export const STATUS_FILTERS = [
  { id: "todo", label: "Chưa liên hệ", statuses: ["new", "failed"] },
  { id: "contacted", label: "Đã gửi", statuses: ["contacted", "sending"] },
  { id: "replied", label: "Đã phản hồi", statuses: ["replied"] },
  { id: "closed", label: "Đã đóng", statuses: ["not_interested", "unsubscribed", "bounced", "skipped"] },
  { id: "all", label: "Tất cả", statuses: null },
];

export async function invokeOutreach(action, payload = {}) {
  const { data, error } = await supabase.functions.invoke("outreach-email", { body: { action, ...payload } });
  if (error) {
    let message = error.message || "Không thể gọi dịch vụ Outreach.";
    let details = null;
    try {
      details = await error.context?.json?.();
      if (details?.error) message = details.error;
    } catch {
      // Giữ thông báo gốc.
    }
    if (!details && /not found|404|Failed to send/i.test(message)) message = "Edge Function outreach-email chưa được triển khai trên Supabase.";
    throw new Error(message);
  }
  if (data?.error) throw new Error(data.error);
  return data;
}

// ───────────── Đọc dữ liệu ─────────────

const escapeLike = (value) => value.replace(/[%_,()]/g, " ").trim();

export async function listLeads({ filter = "todo", emailKind = "", batchId = "", q = "", foundedFrom = "", foundedTo = "", page = 0 } = {}) {
  let query = supabase.from("outreach_leads").select("*", { count: "exact" });
  const statuses = STATUS_FILTERS.find((f) => f.id === filter)?.statuses;
  if (statuses) query = query.in("status", statuses);
  if (emailKind) query = query.eq("email_kind", emailKind);
  if (batchId) query = query.eq("batch_id", batchId);
  if (foundedFrom) query = query.gte("founded_date", foundedFrom);
  if (foundedTo) query = query.lte("founded_date", foundedTo);
  const term = escapeLike(q);
  if (term) query = query.or(`company_name.ilike.%${term}%,tax_code.ilike.%${term}%,email.ilike.%${term}%,representative.ilike.%${term}%,province.ilike.%${term}%`);
  const { data, error, count } = await query
    .order("founded_date", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false })
    .range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1);
  if (error) throw new Error(error.message);
  return { rows: data || [], total: count || 0 };
}

export async function countByStatus() {
  const entries = await Promise.all(STATUS_FILTERS.filter((f) => f.statuses).map(async (f) => {
    const { count, error } = await supabase.from("outreach_leads").select("id", { count: "exact", head: true }).in("status", f.statuses);
    if (error) throw new Error(error.message);
    return [f.id, count || 0];
  }));
  return Object.fromEntries(entries);
}

export async function listTemplates() {
  const { data, error } = await supabase.from("outreach_templates").select("*").order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return data || [];
}

export async function listBatches() {
  const { data, error } = await supabase.from("outreach_import_batches").select("*").order("imported_at", { ascending: false }).limit(60);
  if (error) throw new Error(error.message);
  return data || [];
}

export async function listSuppressions(q = "") {
  let query = supabase.from("outreach_suppressions").select("*").order("created_at", { ascending: false }).limit(300);
  const term = escapeLike(q);
  if (term) query = query.ilike("email", `%${term}%`);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data || [];
}

export async function listSends() {
  const { data, error } = await supabase
    .from("outreach_sends")
    .select("*, outreach_leads(company_name), outreach_templates(name)")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw new Error(error.message);
  return data || [];
}

export async function deleteLeads(ids) {
  const { error } = await supabase.from("outreach_leads").delete().in("id", ids).in("status", ["new", "failed", "skipped"]);
  if (error) throw new Error(error.message);
}

// ───────────── Định dạng ─────────────

export function formatDate(iso) {
  if (!iso) return "—";
  const [y, m, d] = String(iso).slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
}

export function formatDateTime(value) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", dateStyle: "short", timeStyle: "short" }).format(new Date(value));
}

export { emailKind, firstEmail, inspectLead, normalizeLeadMatrix, readLeadFile } from "./outreachFile";

const toPayload = (row) => ({
  company_name: row.company_name,
  tax_code: row.tax_code || "",
  founded_date: row.founded_date ?? "",
  representative: row.representative || "",
  email: row.email || "",
  phone: row.phone || "",
  address: row.address || "",
  province: row.province || "",
  industry: row.industry || "",
});

/** Gửi lên máy chủ theo từng phần 500 dòng; phần đầu tạo đợt nhập, các phần sau dùng lại. */
export async function importLeads({ rows, fileName, dataSource, onProgress }) {
  const valid = rows.filter((r) => !r._errors.length);
  const total = { batch_id: null, received: 0, inserted: 0, duplicates: 0, invalid: rows.length - valid.length, row_errors: [] };
  for (let start = 0; start < valid.length; start += CHUNK) {
    const part = valid.slice(start, start + CHUNK);
    const data = await invokeOutreach("import", {
      batch_id: total.batch_id,
      file_name: fileName,
      data_source: dataSource,
      rows: part.map(toPayload),
    });
    total.batch_id = data.batch_id;
    total.received += data.received || 0;
    total.inserted += data.inserted || 0;
    total.duplicates += data.duplicates || 0;
    total.invalid += data.invalid || 0;
    for (const e of data.row_errors || []) total.row_errors.push({ line: part[e.index]?._line, error: e.error });
    onProgress?.(Math.min(start + CHUNK, valid.length), valid.length);
  }
  return total;
}
