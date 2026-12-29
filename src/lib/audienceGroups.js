import { canSelectContact } from "./emailAudience.js";

/** Khoá dùng cho khách chưa được xếp vào nhóm nào. */
export const NO_GROUP = "none";
export const NO_GROUP_LABEL = "Chưa phân nhóm";

export const groupKey = (contact) => contact.group_id || NO_GROUP;

/** Đọc danh sách nhóm. Cơ sở dữ liệu chưa có bảng nhóm thì trả về null để trang ẩn phần nhóm và chạy như cũ. */
export async function loadAudienceGroups(client) {
  const { data, error } = await client.from("insight_email_groups").select("id,name,sort_order").order("sort_order").order("name");
  if (error) {
    if (["PGRST205", "42P01"].includes(error.code)) return null;
    throw new Error(error.message);
  }
  return data || [];
}

/** Các nhóm kèm số khách; "Chưa phân nhóm" chỉ hiện khi còn khách chưa xếp nhóm. */
export function groupOptions(groups, contacts) {
  const counts = new Map();
  for (const contact of contacts) counts.set(groupKey(contact), (counts.get(groupKey(contact)) || 0) + 1);
  const options = (groups || []).map((group) => ({ key: group.id, name: group.name, count: counts.get(group.id) || 0 }));
  if (counts.get(NO_GROUP)) options.push({ key: NO_GROUP, name: NO_GROUP_LABEL, count: counts.get(NO_GROUP) });
  return options;
}

/** Khách nhận được email, đúng dạng mà phần chọn người nhận dùng. */
export function recipientContacts(contacts) {
  return contacts.filter(canSelectContact).map((contact) => ({ id: contact.id, email: String(contact.email).trim().toLowerCase(),
    name: contact.display_name || null, company: contact.company_name || null, group_id: contact.group_id || null }))
    .sort((a, b) => a.email.localeCompare(b.email));
}

/** Người nhận theo cách gửi đang chọn. Chưa chọn nhóm hoặc chưa tick ai thì trả về rỗng, không bao giờ thành "tất cả". */
export function pickContacts(contacts, mode, group, selected) {
  if (mode === "all") return contacts;
  if (mode === "group") return group ? contacts.filter((contact) => groupKey(contact) === group) : [];
  return contacts.filter((contact) => selected.has(contact.id));
}

// ───────── Nhập danh sách từ Excel / CSV ─────────
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const plain = (value) => String(value ?? "").normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/gi, "d").trim().toLowerCase().replace(/[\s_-]+/g, " ");
const clean = (value) => String(value ?? "").normalize("NFC").replace(/\s+/g, " ").trim();
const HEADERS = {
  email: ["email", "e mail", "mail"],
  name: ["name", "display name", "customer name", "ten", "ten khach hang"],
  company: ["company", "company name", "cong ty", "ten cong ty"],
  group: ["group", "group name", "nhom", "nhom khach", "nhom khach hang"],
  status: ["status", "trang thai"],
};

export function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  const endRow = () => { row.push(cell.trim()); if (row.some(Boolean)) rows.push(row); row = []; cell = ""; };
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    const next = text[index + 1];
    if (char === '"' && quoted && next === '"') { cell += '"'; index += 1; }
    else if (char === '"') quoted = !quoted;
    else if (char === "," && !quoted) { row.push(cell.trim()); cell = ""; }
    else if ((char === "\n" || char === "\r") && !quoted) { if (char === "\r" && next === "\n") index += 1; endRow(); }
    else cell += char;
  }
  endRow();
  return rows;
}

/** Đổi bảng (Excel hoặc CSV) thành danh sách khách; bỏ dòng email sai, email trùng thì giữ dòng cuối. */
export function audienceRecords(matrix) {
  if (!matrix.length) return [];
  const header = matrix[0].map(plain);
  const hasHeader = header.some((value) => HEADERS.email.includes(value));
  const column = (key, fallback) => (hasHeader ? header.findIndex((value) => HEADERS[key].includes(value)) : fallback);
  const columns = { email: column("email", 0), name: column("name", 1), company: column("company", 2), group: column("group", -1), status: column("status", -1) };
  const records = new Map();
  for (const row of hasHeader ? matrix.slice(1) : matrix) {
    const read = (key) => (columns[key] >= 0 ? clean(row[columns[key]]) : "");
    const email = read("email").toLowerCase();
    if (!EMAIL_RE.test(email)) continue;
    records.set(email, { email, name: read("name"), company: read("company"), group: read("group"),
      unsubscribed: ["unsubscribed", "da ngung nhan", "ngung nhan"].includes(plain(read("status"))) });
  }
  // Excel lưu CSV kiểu cũ làm mất dấu tiếng Việt và không khôi phục được, nên dừng lại trước khi ghi đè tên khách.
  if ([...records.values()].some((r) => [r.name, r.company, r.group].some((v) => /\uFFFD|\p{L}\?|\?\p{L}/u.test(v)))) {
    throw new Error("File bị lỗi dấu tiếng Việt (ví dụ \"Ch? Nhi\"). Hãy dùng file Excel .xlsx, hoặc lưu lại dạng \"CSV UTF-8\" rồi nhập lại.");
  }
  return [...records.values()];
}

export async function readAudienceFile(file) {
  if (file.size > 5 * 1024 * 1024) throw new Error("File vượt quá giới hạn 5 MB.");
  if (/\.xlsx$/i.test(file.name)) {
    const { default: readXlsxFile } = await import("read-excel-file");
    return audienceRecords(await readXlsxFile(file));
  }
  if (/\.csv$/i.test(file.name)) return audienceRecords(parseCsv((await file.text()).replace(/^\uFEFF/, "")));
  throw new Error("Vui lòng chọn file Excel .xlsx hoặc CSV.");
}

/**
 * So file với danh sách hiện có. Khách đã có: chỉ cập nhật tên, công ty, nhóm (ô trống thì giữ nguyên) và
 * KHÔNG đổi trạng thái nhận email, để người đã huỷ nhận không bị bật lại. Khách mới: thêm vào danh sách.
 */
export function planAudienceImport(records, audience, groups) {
  const current = new Map(audience.map((contact) => [String(contact.email).trim().toLowerCase(), contact]));
  const known = new Set([...(groups || []).map((group) => plain(group.name)), plain(NO_GROUP_LABEL)]);
  const newGroups = [];
  if (groups) for (const { group } of records) {
    if (group && !known.has(plain(group))) { known.add(plain(group)); newGroups.push(group); }
  }
  return { updates: records.filter((r) => current.has(r.email)), inserts: records.filter((r) => !current.has(r.email)), newGroups, current };
}

/** Dòng để ghi vào cơ sở dữ liệu, sau khi các nhóm mới đã được tạo. */
export function importRows(plan, groups, now = new Date().toISOString()) {
  const ids = new Map((groups || []).map((group) => [plain(group.name), group.id]));
  const withGroup = (record, before) => {
    if (!groups) return {};
    if (!record.group) return { group_id: before };
    return { group_id: ids.get(plain(record.group)) || null };
  };
  return {
    updates: plan.updates.map((record) => {
      const contact = plan.current.get(record.email);
      return { email: contact.email, display_name: record.name || contact.display_name || null,
        company_name: record.company || contact.company_name || null, ...withGroup(record, contact.group_id || null) };
    }),
    inserts: plan.inserts.map((record) => ({ email: record.email, display_name: record.name || null, company_name: record.company || null,
      language: "both", status: record.unsubscribed ? "unsubscribed" : "subscribed", consent_source: "File import", consent_at: now, ...withGroup(record, null) })),
  };
}
