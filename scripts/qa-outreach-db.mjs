// Kiểm thử migration Outreach trên Postgres nhúng (PGlite):  npm run qa:outreach-db
process.on("uncaughtException", (e) => {
  console.error(e.message, e.where || "", e.detail || "");
  process.exit(1);
});
import { PGlite } from "@electric-sql/pglite";
import { citext } from "@electric-sql/pglite/contrib/citext";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const root = new URL("../", import.meta.url).pathname;
const db = new PGlite({ extensions: { citext } });
await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
create schema auth; create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql as $$select null::uuid$$;`);
const sql = readFileSync(root + "supabase/migrations/20261130090000_facs_outreach.sql", "utf8");
await db.exec(sql);
await db.exec(sql); // chạy lại lần hai không lỗi (idempotent)
console.log("✓ migration chạy được và chạy lại được");

const one = async (q, args = []) => (await db.query(q, args)).rows[0];
const all = async (q, args = []) => (await db.query(q, args)).rows;

// Nhập: trùng MST trong cùng lô và giữa các lô đều bị bỏ qua.
const batch = (await one(`insert into outreach_import_batches(file_name,data_source) values('a.xlsx','NCC X - HĐ 1') returning id`)).id;
const rows = [
  { company_name: "A", tax_code: "0311111111", email: "a@a.vn", email_kind: "business", founded_date: "2026-11-28" },
  { company_name: "A trùng", tax_code: "0311-111-111", email: "a2@a.vn", email_kind: "business" },
  { company_name: "B", tax_code: "0322222222", email: "agency@dichvu.vn", email_kind: "business" },
  { company_name: "C", tax_code: "0333333333", email: "agency@dichvu.vn", email_kind: "business" },
  { company_name: "D", tax_code: "0344444444", email: "gd@gmail.com", email_kind: "personal" },
  { company_name: "E", tax_code: "0355555555", email: "chan@e.vn", email_kind: "business" },
  { company_name: "F không MST", email: "f@f.vn", email_kind: "business" },
  { company_name: "G không MST", email: "g@g.vn", email_kind: "business" },
];
let r = (await one(`select outreach_import_leads($1, $2::jsonb) as r`, [batch, JSON.stringify(rows)])).r;
assert.deepEqual(r, { received: 8, inserted: 7, duplicates: 1 });
r = (await one(`select outreach_import_leads($1, $2::jsonb) as r`, [batch, JSON.stringify(rows.slice(0, 2))])).r;
assert.deepEqual(r, { received: 2, inserted: 0, duplicates: 2 });
const b = await one(`select rows_received, inserted, duplicates from outreach_import_batches where id=$1`, [batch]);
assert.deepEqual(b, { rows_received: 10, inserted: 7, duplicates: 3 });
console.log("✓ nhập dữ liệu chống trùng MST (cả '0311-111-111')");

const id = async (name) => (await one(`select id from outreach_leads where company_name=$1`, [name])).id;
const ids = {};
for (const name of ["A", "B", "C", "D", "E", "F không MST", "G không MST"]) ids[name] = await id(name);
const claim = async (list) => (await all(`select id, company_name from outreach_claim_leads($1::uuid[])`, [list])).map((x) => x.company_name).sort();

// Danh sách chặn + email cá nhân.
await db.query(`insert into outreach_suppressions(email, reason) values('chan@e.vn','unsubscribed')`);
let got = await claim([ids.A, ids.D, ids.E]);
assert.deepEqual(got, ["A"], "chỉ A được khóa: D là email cá nhân (chưa bật), E đã từ chối nhận");
assert.equal((await one(`select status from outreach_leads where id=$1`, [ids.E])).status, "unsubscribed");
assert.equal((await one(`select status from outreach_leads where id=$1`, [ids.D])).status, "new");
assert.equal((await one(`select status from outreach_leads where id=$1`, [ids.A])).status, "sending");
console.log("✓ chặn email đã từ chối nhận và email cá nhân");

// Bấm gửi 2 lần: dòng đang gửi không bị khóa lần nữa.
assert.deepEqual(await claim([ids.A]), []);
console.log("✓ không khóa trùng dòng đang gửi");

// Mô phỏng gửi xong A; dòng đã liên hệ không bao giờ gửi lại.
await db.query(`update outreach_leads set status='contacted', contacted_at=now() where id=$1`, [ids.A]);
await db.query(`insert into outreach_sends(lead_id, sender_email, to_email, subject, status) values($1,'contact@facs.vn','a@a.vn','[QC] x','sent')`, [ids.A]);
assert.deepEqual(await claim([ids.A]), []);
console.log("✓ doanh nghiệp đã nhận email không bị gửi lại");

// Email dùng chung (đơn vị dịch vụ thành lập): B gửi rồi thì C bị bỏ qua.
assert.deepEqual(await claim([ids.B]), ["B"]);
await db.query(`update outreach_leads set status='contacted' where id=$1`, [ids.B]);
assert.deepEqual(await claim([ids.C]), []);
const c = await one(`select status, last_error from outreach_leads where id=$1`, [ids.C]);
assert.equal(c.status, "skipped");
assert.match(c.last_error, /công ty khác: B/);
console.log("✓ email dùng chung cho nhiều công ty chỉ nhận một thư");

// Bật email cá nhân.
await db.query(`update outreach_settings set allow_personal_emails=true where id=1`);
assert.deepEqual(await claim([ids.D]), ["D"]);
await db.query(`update outreach_leads set status='new' where id=$1`, [ids.D]);
await db.query(`update outreach_settings set allow_personal_emails=false where id=1`);
console.log("✓ bật cài đặt thì gửi được email cá nhân");

// Giới hạn mỗi ngày: đã gửi 1 (A), đặt giới hạn 2 → chỉ khóa thêm được 1.
await db.query(`update outreach_settings set daily_limit=2 where id=1`);
assert.equal((await one(`select outreach_sent_today() as n`)).n, 1);
got = await claim([ids["F không MST"], ids["G không MST"]]);
assert.equal(got.length, 1, "chỉ còn 1 suất hôm nay");
await db.query(`insert into outreach_sends(sender_email, to_email, subject, status) values('contact@facs.vn','x@x.vn','[QC] x','sent')`);
assert.deepEqual(await claim([ids["F không MST"], ids["G không MST"]]), [], "hết hạn mức");
await db.query(`insert into outreach_sends(sender_email, to_email, subject, status, delivery_type) values('contact@facs.vn','t@facs.vn','[THỬ]','sent','test')`);
assert.equal((await one(`select outreach_sent_today() as n`)).n, 2, "email gửi thử không tính vào hạn mức");
console.log("✓ giới hạn số email mỗi ngày (không tính email thử)");

// Dòng kẹt "đang gửi" quá 10 phút → lỗi, không tự gửi lại.
await db.query(`update outreach_leads set claimed_at = now() - interval '11 minutes' where status='sending'`);
await claim([]);
const stuck = await all(`select status, last_error from outreach_leads where claimed_at < now() - interval '10 minutes'`);
assert.ok(stuck.length >= 1 && stuck.every((x) => x.status === "failed" && /gián đoạn/.test(x.last_error)));
console.log("✓ dòng kẹt chuyển sang lỗi");

// Quyền: người đăng nhập không gọi được hàm khóa/nhập.
const grants = await all(`select routine_name, grantee from information_schema.role_routine_grants where routine_name like 'outreach_%' and grantee in ('authenticated','anon')`);
assert.deepEqual(grants.map((g) => `${g.routine_name}:${g.grantee}`).sort(), ["outreach_sent_today:authenticated"]);
const tableGrants = await all(`select privilege_type from information_schema.role_table_grants where table_name='outreach_leads' and grantee='authenticated' order by 1`);
assert.deepEqual(tableGrants.map((g) => g.privilege_type), ["DELETE", "SELECT"]);
console.log("✓ quản trị viên chỉ đọc/xóa trực tiếp; mọi thay đổi khác đi qua Edge Function");

console.log("\nTất cả kiểm thử cơ sở dữ liệu Outreach đều đạt.");
