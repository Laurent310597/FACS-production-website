// Kiểm tra bảo mật kho mã. Chạy: node scripts/qa-security.mjs
// Chỉ in tên file, số dòng và loại lỗi; không bao giờ in giá trị khóa.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

const SECRETS = {
  "khóa Anthropic": /sk-ant-[\w-]{20,}/,
  "khóa OpenAI": /\bsk-(?:proj-|svcacct-)?[A-Za-z0-9_-]{32,}/,
  "khóa bí mật Supabase": /\bsb_secret_[\w-]{10,}|\bsbp_[a-f0-9]{30,}/,
  "khóa GitHub": /\bgh[pousr]_\w{30,}|\bgithub_pat_\w{30,}/,
  "khóa Google": /\bAIza[\w-]{30,}/,
  "khóa Groq hoặc xAI": /\bgsk_\w{20,}|\bxai-\w{20,}/,
  "khóa AWS": /\bAKIA[0-9A-Z]{16}\b/,
  "khóa Vercel": /\bvcp_\w{20,}/,
  "khóa Resend": /\bre_[A-Za-z0-9]{6,}_[A-Za-z0-9]{10,}/,
  "khóa Meta": /\bEAA[A-Za-z0-9]{40,}/,
  "khóa riêng": /-----BEGIN [A-Z ]*PRIVATE KEY/,
  "mật khẩu cơ sở dữ liệu": /postgres(?:ql)?:\/\/[^\s:/]+:[^\s@[\]<>{}$]{4,}@/,
};
const JWT = /eyJ[\w-]{10,}\.(eyJ[\w-]{10,})\.[\w-]{10,}/g;
const BAD_FILE = /(^|\/)\.env(?!\.example$)(\.|$)|\.(eml|msg|pst|pem|key|p12|pfx|sqlite|bak)$/i;
const DATA_FILE = /\.(xlsx?|csv|docx?|pdf)$/i;
const DATA_OK = /^(public\/templates|templates)\//;
const BINARY = /\.(png|jpe?g|webp|gif|avif|ico|woff2?|ttf|otf|mp4|glb|xlsx?|docx?|pdf|zip)$/i;

const problems = [];
const files = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8", maxBuffer: 1e8 }).split("\0").filter(Boolean);

for (const file of files) {
  if (BAD_FILE.test(file)) problems.push(`${file}: loại file không được đưa lên kho công khai`);
  if (DATA_FILE.test(file) && !DATA_OK.test(file)) problems.push(`${file}: file dữ liệu nằm ngoài thư mục mẫu`);
  if (BINARY.test(file) || !existsSync(file)) continue;
  readFileSync(file, "utf8").split("\n").forEach((line, i) => {
    for (const [name, re] of Object.entries(SECRETS)) if (re.test(line)) problems.push(`${file}:${i + 1}: ${name}`);
    for (const m of line.matchAll(JWT)) {
      let role = "";
      try { role = JSON.parse(Buffer.from(m[1], "base64url").toString()).role; } catch { /* không phải JWT */ }
      if (role && role !== "anon") problems.push(`${file}:${i + 1}: khóa Supabase quyền ${role}`);
    }
  });
}

// Hàm máy chủ nào nhận diện người dùng thì phải kiểm tra danh sách quản trị.
const fnDir = "supabase/functions";
if (existsSync(fnDir)) for (const name of readdirSync(fnDir)) {
  const entry = join(fnDir, name, "index.ts");
  if (!existsSync(entry)) continue;
  const code = readFileSync(entry, "utf8");
  if (/auth\.getUser\(/.test(code) && !/from\("cms_admins"\)/.test(code)) problems.push(`${fnDir}/${name}/index.ts: có đăng nhập nhưng chưa kiểm tra quyền quản trị`);
}

// Đoạn script trong index.html phải khớp mã băm trong vercel.json, nếu không trình duyệt sẽ chặn nó.
const csp = JSON.parse(readFileSync("vercel.json", "utf8")).headers.flatMap((h) => h.headers).find((h) => h.key === "Content-Security-Policy")?.value || "";
if (!csp) problems.push("vercel.json: thiếu Content-Security-Policy");
else for (const m of readFileSync("index.html", "utf8").replace(/\r\n/g, "\n").matchAll(/<script>([\s\S]*?)<\/script>/g)) {
  const hash = `'sha256-${createHash("sha256").update(m[1]).digest("base64")}'`;
  if (!csp.includes(hash)) problems.push(`index.html: script đã đổi, cần thay mã băm trong vercel.json thành ${hash}`);
}

if (problems.length) {
  console.error(`Có ${problems.length} vấn đề bảo mật:\n- ${problems.join("\n- ")}`);
  process.exit(1);
}
console.log(`Đạt. Đã kiểm tra ${files.length} file.`);
