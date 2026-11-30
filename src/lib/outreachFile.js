// Đọc file Excel/CSV danh sách doanh nghiệp mới. Không phụ thuộc Supabase để kiểm thử được (npm run qa:outreach).

const MAX_FILE_SIZE = 20 * 1024 * 1024;
const MAX_ROWS = 20000;

// ───────────── Đọc file Excel / CSV ─────────────

const EMAIL_RE = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[A-Za-z]{2,}$/;
const PERSONAL_DOMAINS = new Set([
  "gmail.com", "googlemail.com", "yahoo.com", "yahoo.com.vn", "ymail.com", "rocketmail.com",
  "hotmail.com", "hotmail.com.vn", "outlook.com", "outlook.com.vn", "live.com", "msn.com",
  "icloud.com", "me.com", "mac.com", "aol.com", "proton.me", "protonmail.com", "zoho.com",
  "gmx.com", "mail.com", "yandex.com", "qq.com", "163.com", "126.com", "naver.com", "daum.net",
]);

export function firstEmail(value) {
  const list = String(value ?? "").split(/[;,\s]+/).map((v) => v.trim().toLowerCase()).filter(Boolean);
  return { email: list.find((e) => EMAIL_RE.test(e)) || "", raw: list };
}

export function emailKind(email) {
  if (!email || !EMAIL_RE.test(email)) return "none";
  return PERSONAL_DOMAINS.has(email.split("@")[1]) ? "personal" : "business";
}

function normalizeHeader(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

// Tên cột thường gặp trong file dữ liệu doanh nghiệp mới (các nhà cung cấp đặt tên khác nhau).
const COLUMN_ALIASES = {
  company_name: ["ten doanh nghiep", "ten cong ty", "ten dn", "ten", "doanh nghiep", "ten tieng viet", "company", "company name"],
  tax_code: ["ma so thue", "mst", "ma so doanh nghiep", "ma doanh nghiep", "ma so dn", "ma dn", "tax code", "tax id"],
  founded_date: ["ngay thanh lap", "ngay cap", "ngay cap phep", "ngay dang ky", "ngay dang ky lan dau", "ngay hoat dong", "ngay bat dau hoat dong", "founded date", "established"],
  representative: ["nguoi dai dien", "ten nguoi dai dien", "ho ten nguoi dai dien", "ten giam doc", "nguoi dai dien phap luat", "dai dien phap luat", "nguoi dai dien theo phap luat", "giam doc", "chu so huu", "representative", "legal representative", "director"],
  email: ["email", "e mail", "thu dien tu", "dia chi email", "email lien he"],
  phone: ["dien thoai", "so dien thoai", "sdt", "dt", "phone", "tel", "mobile"],
  address: ["dia chi", "dia chi tru so", "dia chi tru so chinh", "tru so chinh", "address"],
  province: ["tinh thanh", "tinh thanh pho", "tinh", "thanh pho", "tinh tp", "province", "city"],
  industry: ["nganh nghe", "nganh nghe kinh doanh", "nganh nghe chinh", "nganh chinh", "nganh nghe kinh doanh chinh", "linh vuc", "industry"],
};
const aliasLookup = new Map(Object.entries(COLUMN_ALIASES).flatMap(([key, list]) => list.map((alias) => [normalizeHeader(alias), key])));

const pad = (n) => String(n).padStart(2, "0");

function cellValue(key, value) {
  if (value === null || value === undefined) return "";
  if (value instanceof Date) return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`;
  if (key === "founded_date" && typeof value === "number") return value; // số ngày Excel, máy chủ tự đổi
  return String(value).trim();
}

function parseCsv(text) {
  const firstLine = text.split(/\r?\n/, 1)[0] || "";
  const delimiter = [",", ";", "\t"].sort((a, b) => firstLine.split(b).length - firstLine.split(a).length)[0];
  const rows = [];
  let row = [];
  let value = "";
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    const next = text[i + 1];
    if (quoted) {
      if (ch === '"' && next === '"') {
        value += '"';
        i += 1;
      } else if (ch === '"') quoted = false;
      else value += ch;
      continue;
    }
    if (ch === '"') quoted = true;
    else if (ch === delimiter) {
      row.push(value);
      value = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && next === "\n") i += 1;
      row.push(value);
      rows.push(row);
      row = [];
      value = "";
    } else value += ch;
  }
  row.push(value);
  rows.push(row);
  return rows;
}

/** Kiểm tra nhanh ở trình duyệt để báo lỗi ngay; máy chủ kiểm tra lại khi nhập. */
export function inspectLead(row) {
  const errors = [];
  const flags = [];
  if (!String(row.company_name || "").trim()) errors.push("thiếu tên doanh nghiệp");
  const { email, raw } = firstEmail(row.email);
  if (raw.length && !email) errors.push(`email sai: ${raw[0]}`);
  const kind = emailKind(email);
  if (kind === "none") flags.push("không có email");
  if (kind === "personal") flags.push("email cá nhân");
  if (!String(row.tax_code || "").trim()) flags.push("thiếu MST (không chống trùng được)");
  return { errors, flags, email, kind };
}

/** Trả về { rows, errors, unknownHeaders } — rows có _line (số dòng trong file), _errors, _flags, _kind. */
export function normalizeLeadMatrix(matrix) {
  let headerIndex = -1;
  let keys = [];
  for (let i = 0; i < Math.min(matrix.length, 15); i += 1) {
    const mapped = (matrix[i] || []).map((cell) => aliasLookup.get(normalizeHeader(cell)) || null);
    if (mapped.includes("company_name") && (mapped.includes("tax_code") || mapped.includes("email"))) {
      headerIndex = i;
      keys = mapped;
      break;
    }
  }
  if (headerIndex < 0) {
    return { rows: [], errors: ["Không tìm thấy dòng tiêu đề có cột “Tên doanh nghiệp” và “Mã số thuế” hoặc “Email”. Hãy dùng file mẫu hoặc đổi tên cột."] };
  }
  const unknownHeaders = (matrix[headerIndex] || []).filter((cell, index) => String(cell ?? "").trim() && !keys[index]).map(String);
  const rows = [];
  for (let i = headerIndex + 1; i < matrix.length; i += 1) {
    const source = matrix[i] || [];
    if (!source.some((cell) => String(cell ?? "").trim())) continue;
    const row = { _line: i + 1 };
    keys.forEach((key, index) => {
      if (!key || row[key] !== undefined) return;
      row[key] = cellValue(key, source[index]);
    });
    const check = inspectLead(row);
    row._errors = check.errors;
    row._flags = check.flags;
    row._kind = check.kind;
    rows.push(row);
  }
  if (!rows.length) return { rows: [], errors: ["File không có dòng dữ liệu nào."] };
  if (rows.length > MAX_ROWS) return { rows: [], errors: [`Tối đa ${MAX_ROWS.toLocaleString("vi-VN")} dòng mỗi file (file có ${rows.length.toLocaleString("vi-VN")} dòng). Hãy chia nhỏ file.`] };
  return { rows, errors: [], unknownHeaders };
}

export async function readLeadFile(file) {
  if (!file) throw new Error("Vui lòng chọn file.");
  if (file.size > MAX_FILE_SIZE) throw new Error("File vượt quá 20 MB.");
  const ext = file.name.split(".").pop()?.toLowerCase();
  let matrix;
  if (ext === "csv") matrix = parseCsv((await file.text()).replace(/^\uFEFF/, ""));
  else if (ext === "xlsx") {
    const { default: readXlsxFile } = await import("read-excel-file");
    matrix = await readXlsxFile(file);
  } else throw new Error("Chỉ nhận file .xlsx hoặc .csv. Với file .xls cũ, hãy lưu lại dưới dạng .xlsx.");
  return normalizeLeadMatrix(matrix);
}

