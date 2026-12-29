// Kiểm thử nhóm khách nhận email:  npm run qa:audience-groups   (dữ liệu trong file này là giả)
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { audienceRecords, groupOptions, importRows, loadAudienceGroups, NO_GROUP, parseCsv, pickContacts, planAudienceImport, recipientContacts } from "../src/lib/audienceGroups.js";

const groups = [{ id: "g1", name: "Khách của FACS" }, { id: "g2", name: "Khách tiềm năng" }];
const contact = (id, group_id, extra = {}) => ({ id, email: `${id}@example.com`, status: "subscribed", group_id, ...extra });

test("đếm theo nhóm, kể cả nhóm trống và khách chưa phân nhóm", () => {
  const options = groupOptions(groups, [contact("a", "g1"), contact("b", "g1"), contact("c", null)]);
  assert.deepEqual(options.map((o) => [o.key, o.count]), [["g1", 2], ["g2", 0], [NO_GROUP, 1]]);
});

test("chọn người nhận: đúng nhóm, đúng khách tick, và chưa chọn gì thì không gửi cho ai", () => {
  const contacts = recipientContacts([contact("a", "g1"), contact("b", "g1"), contact("x", "g1", { status: "unsubscribed" }), contact("c", null)]);
  const ids = (...args) => pickContacts(contacts, ...args).map((c) => c.id);
  assert.deepEqual(ids("all", "", new Set()), ["a", "b", "c"]);
  assert.deepEqual(ids("group", "g1", new Set(["c"])), ["a", "b"], "khách đã ngừng nhận không được gửi");
  assert.deepEqual(ids("group", NO_GROUP, new Set()), ["c"]);
  assert.deepEqual(ids("selected", "g1", new Set(["c"])), ["c"]);
  assert.deepEqual([ids("group", "", new Set()), ids("selected", "", new Set())], [[], []]);
});

test("nhập file: khách đã có giữ trạng thái nhận email, ô trống giữ giá trị cũ, khách mới được thêm", () => {
  const audience = [contact("a", null, { display_name: "Ch? A", company_name: "Cũ" }), contact("b", "g2", { status: "unsubscribed" })];
  const records = audienceRecords([
    ["STT", "Email", "Tên", "Công ty", "Nhóm", "Gợi ý nhóm", "Trạng thái"],
    [1, "A@example.com", "Chị A", null, "khách của facs", "Khách tiềm năng", "Đang nhận"],
    [2, "b@example.com", "B", "Công ty B", null, "Khách của FACS", "Đang nhận"],
    [3, "moi@example.com", "Mới", null, "Nhà cung cấp", null, "Đang nhận"],
    [4, "ngung@example.com", "Ngừng", null, null, null, "Đã ngừng nhận"],
    [5, "không phải email", "", "", "", "", ""],
  ]);
  const plan = planAudienceImport(records, audience, groups);
  assert.deepEqual([plan.updates.length, plan.inserts.length, plan.newGroups], [2, 2, ["Nhà cung cấp"]]);
  const rows = importRows(plan, [...groups, { id: "g3", name: "Nhà cung cấp" }]);
  assert.deepEqual(rows.updates[0], { email: "a@example.com", display_name: "Chị A", company_name: "Cũ", group_id: "g1" });
  assert.equal(rows.updates[1].group_id, "g2", "cột Gợi ý nhóm không được dùng làm nhóm");
  assert.ok(rows.updates.every((row) => !("status" in row)));
  assert.deepEqual(rows.inserts.map((row) => [row.group_id, row.status]), [["g3", "subscribed"], [null, "unsubscribed"]]);
});

test("chưa có bảng nhóm thì nhập như cũ, không ghi cột nhóm", () => {
  const plan = planAudienceImport(audienceRecords([["email", "group"], ["a@example.com", "X"]]), [], null);
  assert.deepEqual(plan.newGroups, []);
  assert.ok(!("group_id" in importRows(plan, null).inserts[0]));
});

test("file lỗi dấu tiếng Việt bị từ chối; CSV không tiêu đề vẫn đọc được", () => {
  for (const name of ["Ch? Nhi", "V\uFFFDng lai"]) assert.throws(() => audienceRecords([["email", "name"], ["a@example.com", name]]), /lỗi dấu/);
  assert.equal(audienceRecords(parseCsv('a@example.com,"Lan, Chị",Công ty\r\n'))[0].name, "Lan, Chị");
});

test("chỉ lỗi thiếu bảng mới được bỏ qua khi đọc nhóm", async () => {
  const client = (error, data) => { const q = { select: () => q, order: () => q, then: (ok) => ok({ data, error }) }; return { from: () => q }; };
  assert.equal(await loadAudienceGroups(client({ code: "PGRST205", message: "x" })), null);
  await assert.rejects(() => loadAudienceGroups(client({ code: "42501", message: "permission denied" })), /permission denied/);
});

test("cơ sở dữ liệu: quyền quản trị, tên nhóm không trùng, xoá nhóm không xoá khách", async () => {
  const db = new PGlite();
  const admin = "00000000-0000-4000-8000-000000000001";
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth; grant usage on schema auth to authenticated, anon;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
    create function public.is_cms_admin() returns boolean language sql stable as $$ select auth.uid() = '${admin}'::uuid $$;
    create table public.insight_email_audience (id uuid primary key default gen_random_uuid(), email text unique not null, status text not null default 'subscribed');
    alter table public.insight_email_audience enable row level security;
    grant select, insert, update, delete on public.insight_email_audience to authenticated;
    grant select on public.insight_email_audience to service_role;
    create policy a on public.insight_email_audience for all to authenticated using (public.is_cms_admin()) with check (public.is_cms_admin());
    insert into public.insight_email_audience (email, status) values ('a@example.com', 'subscribed'), ('b@example.com', 'unsubscribed');
  `);
  await db.exec(readFileSync(new URL("../supabase/migrations/20261229060000_audience_groups.sql", import.meta.url), "utf8"));
  const as = (uid, role) => db.exec(`reset role; set test.uid = '${uid}'; set role ${role};`);
  const rows = async (sql) => (await db.query(sql)).rows;

  await as(admin, "authenticated");
  const [first] = await rows("select * from insight_email_groups order by sort_order");
  assert.equal(first.name, "Khách của FACS");
  assert.equal((await rows("select * from insight_email_audience where group_id is null")).length, 2, "chưa ai bị tự xếp nhóm");
  await assert.rejects(() => db.query("insert into insight_email_groups(name) values ('khách CỦA facs')"), /duplicate key/);
  await db.query(`insert into insight_email_audience(email, group_id) values ('a@example.com', '${first.id}'), ('b@example.com', '${first.id}')
    on conflict (email) do update set group_id = excluded.group_id`);
  assert.deepEqual((await rows("select status from insight_email_audience order by email")).map((r) => r.status), ["subscribed", "unsubscribed"]);
  await db.query(`delete from insight_email_groups where id = '${first.id}'`);
  assert.equal((await rows("select * from insight_email_audience where group_id is null")).length, 2);

  await as("00000000-0000-4000-8000-000000000009", "authenticated");
  assert.equal((await rows("select * from insight_email_groups")).length, 0);
  await assert.rejects(() => db.query("insert into insight_email_groups(name) values ('X')"), /row-level security/);
  await as("", "anon");
  await assert.rejects(() => db.query("select * from insight_email_groups"), /permission denied/);
  await as("", "service_role");
  assert.equal((await rows("select id, email, status from insight_email_audience")).length, 2, "hàm gửi email vẫn đọc được danh sách");
});
