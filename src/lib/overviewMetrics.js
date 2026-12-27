// Phép tính dùng chung cho các trang tổng quan của CMS. Mọi mốc tháng/ngày theo giờ Việt Nam.
const dayFormat = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit", day: "2-digit" });
const DAY_MS = 86400000;
const PAGE_SIZE = 1000;

export function vietnamDay(value = new Date()) {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? "" : dayFormat.format(date);
}

/** `count` tháng gần nhất, cũ → mới: [{ key: "2026-12", label: "T12", title: "Tháng 12/2026" }] */
export function recentMonths(count = 12, now = new Date()) {
  const [year, month] = vietnamDay(now).split("-").map(Number);
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(Date.UTC(year, month - count + index, 1));
    const m = date.getUTCMonth() + 1;
    const y = date.getUTCFullYear();
    return { key: `${y}-${String(m).padStart(2, "0")}`, label: `T${m}`, title: `Tháng ${m}/${y}` };
  });
}

export function countByMonth(rows, field, months) {
  const totals = new Map(months.map((month) => [month.key, 0]));
  for (const row of rows) {
    const key = row[field] ? vietnamDay(row[field]).slice(0, 7) : "";
    if (totals.has(key)) totals.set(key, totals.get(key) + 1);
  }
  return months.map((month) => ({ ...month, value: totals.get(month.key) }));
}

/** Đếm theo nhãn, lớn → nhỏ; phần ngoài `limit` gộp vào "Khác". */
export function countByLabel(rows, getLabel, limit = 6) {
  const totals = new Map();
  for (const row of rows) {
    const label = getLabel(row);
    totals.set(label, (totals.get(label) || 0) + 1);
  }
  const sorted = [...totals].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value || a.label.localeCompare(b.label, "vi"));
  if (sorted.length <= limit) return sorted;
  const rest = sorted.slice(limit - 1).reduce((sum, item) => sum + item.value, 0);
  return [...sorted.slice(0, limit - 1), { label: "Khác", value: rest }];
}

export function daysSince(value, now = new Date()) {
  const time = Date.parse(value || "");
  return Number.isFinite(time) ? Math.max(0, Math.floor((now.getTime() - time) / DAY_MS)) : null;
}

/** Trục số chẵn cho biểu đồ cột: [0, giữa, đỉnh]; đỉnh luôn ≥ giá trị lớn nhất. */
export function axisTicks(max) {
  if (max <= 2) return max <= 1 ? [0, 1] : [0, 1, 2];
  const power = 10 ** Math.floor(Math.log10(max / 2));
  const step = [1, 2, 3, 4, 5, 10].map((n) => n * power).find((n) => n * 2 >= max);
  return [0, step, step * 2];
}

/** Đọc hết các dòng (Supabase giới hạn 1.000 dòng mỗi lượt). `build` phải trả về truy vấn đã sắp xếp ổn định. */
export async function fetchAllRows(build) {
  const rows = [];
  for (let start = 0; ; start += PAGE_SIZE) {
    const { data, error } = await build().range(start, start + PAGE_SIZE - 1);
    if (error) throw new Error(error.message);
    rows.push(...(data || []));
    if (!data || data.length < PAGE_SIZE) return rows;
  }
}

/** Lượt đọc từng bài Insights, nhiều → ít. Một bài có thể có nhiều đường dẫn (Việt, Anh, cũ); đường dẫn lạ gộp theo chính nó. */
export function countArticleViews(posts, events) {
  const bySlug = new Map(posts.flatMap((post) => [post.slug, post.slug_vi, post.slug_en].filter(Boolean).map((slug) => [slug, post])));
  const totals = new Map();
  for (const event of events) {
    const slug = event.path.replace(/^\/insights\//, "").replace(/\/+$/, "");
    const post = bySlug.get(slug);
    const key = post?.id || event.path;
    const item = totals.get(key) || { id: post?.id || null, title: post?.title_vi || post?.title_en || event.path, views: 0, readers: new Set() };
    item.views += 1;
    item.readers.add(event.session_id);
    totals.set(key, item);
  }
  return [...totals.values()].map(({ readers, ...item }) => ({ ...item, sessions: readers.size })).sort((a, b) => b.views - a.views || a.title.localeCompare(b.title, "vi"));
}
