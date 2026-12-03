// Đọc số tiền VND bằng chữ theo cách ghi trên hóa đơn (vd. 1.005.000 → "Một triệu không trăm linh năm nghìn đồng").
const VI_DIGITS = ["không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín"];
const readTriple = (n, full) => {
  const h = Math.floor(n / 100), t = Math.floor((n % 100) / 10), u = n % 10, out = [];
  if (h > 0 || full) out.push(`${VI_DIGITS[h]} trăm`);
  if (t > 1) out.push(`${VI_DIGITS[t]} mươi`);
  else if (t === 1) out.push("mười");
  else if (u > 0 && (h > 0 || full)) out.push("linh");
  if (u > 0) out.push(u === 1 && t > 1 ? "mốt" : u === 5 && t > 0 ? "lăm" : VI_DIGITS[u]);
  return out.join(" ");
};
const readBelowBillion = (n, full) => {
  const parts = [], groups = [[Math.floor(n / 1e6), " triệu"], [Math.floor(n / 1e3) % 1000, " nghìn"], [n % 1000, ""]];
  let started = full;
  for (const [g, unit] of groups) { if (!g) continue; parts.push(readTriple(g, started) + unit); started = true; }
  return parts.join(" ");
};
const readNumberVi = (n, full = false) => {
  if (n >= 1e9) { const low = n % 1e9, head = `${readNumberVi(Math.floor(n / 1e9), full)} tỷ`; return low ? `${head} ${readBelowBillion(low, true)}` : head; }
  return readBelowBillion(n, full);
};
export const vndInWords = (value) => {
  const n = Math.round(Math.abs(Number(value) || 0));
  const text = n === 0 ? "không" : readNumberVi(n);
  return `${text.charAt(0).toUpperCase()}${text.slice(1)} đồng`;
};
