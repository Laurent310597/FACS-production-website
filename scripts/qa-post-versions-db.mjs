// Kiểm thử lịch sử phiên bản và thùng rác:  npm run qa:post-versions
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

const db = new PGlite();
const admin = "00000000-0000-4000-8000-000000000001";
const outsider = "00000000-0000-4000-8000-000000000002";
await db.exec(`
  create role anon; create role authenticated; create role service_role bypassrls;
  create schema auth; create schema facs_internal;
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
  grant usage on schema auth to authenticated, anon;
  create function public.is_cms_admin() returns boolean language sql stable as $$ select auth.uid() = '${admin}'::uuid $$;
  create table public.posts (id uuid primary key default gen_random_uuid(), slug text, title_vi text, content_vi text,
    status text default 'draft', email_notification_status text, created_by uuid, updated_at timestamptz default now());
  grant select, insert, update, delete on public.posts to authenticated;
`);
await db.exec(readFileSync(new URL("../supabase/migrations/20261227150000_post_versions.sql", import.meta.url), "utf8"));

const as = async (uid, role = "authenticated") => { await db.exec(`reset role; set test.uid = '${uid}'; set role ${role};`); };
const rows = async (sql, args = []) => (await db.query(sql, args)).rows;

await as(admin);
const [{ id }] = await rows("insert into posts(slug, title_vi, content_vi) values ('a', 'Bản 1', 'Nội dung') returning id");
assert.equal((await rows("select * from post_versions")).length, 0, "bài mới chưa có phiên bản cũ");

await db.query("update posts set title_vi = 'Bản 2' where id = $1", [id]);
let versions = await rows("select * from post_versions order by id");
assert.equal(versions.length, 1);
assert.equal(versions[0].snapshot.title_vi, "Bản 1");
assert.equal(versions[0].created_by, admin);
assert.ok(!("email_notification_status" in versions[0].snapshot));

await db.query("update posts set email_notification_status = 'sent', updated_at = now() + interval '1 minute' where id = $1", [id]);
await db.query("update posts set title_vi = 'Bản 2' where id = $1", [id]);
assert.equal((await rows("select * from post_versions")).length, 1, "đổi trạng thái email hoặc lưu lại y nguyên không tạo phiên bản");

for (let i = 3; i <= 40; i += 1) await db.query("update posts set title_vi = $2 where id = $1", [id, `Bản ${i}`]);
assert.equal((await rows("select * from post_versions")).length, 30, "giữ 30 bản gần nhất");

await db.query("delete from posts where id = $1", [id]);
versions = await rows("select * from post_versions where kind = 'delete'");
assert.equal(versions.length, 1);
assert.equal(versions[0].snapshot.title_vi, "Bản 40", "thùng rác giữ nội dung cuối cùng");

await assert.rejects(() => db.query("insert into post_versions(post_id, kind, snapshot) values (gen_random_uuid(), 'update', '{}')"), /permission denied/);
await assert.rejects(() => db.query("update post_versions set snapshot = '{}'"), /permission denied/);
await as(outsider);
assert.equal((await rows("select * from post_versions")).length, 0, "không phải quản trị thì không thấy gì");
await db.query("delete from post_versions");
await as(admin);
assert.equal((await rows("select * from post_versions")).length, 30, "không phải quản trị thì không xoá được gì");
await as("", "anon");
await assert.rejects(() => db.query("select * from post_versions"), /permission denied/);
await as(admin);
await db.query("delete from post_versions where post_id = $1", [id]);
assert.equal((await rows("select * from post_versions")).length, 0, "quản trị xoá vĩnh viễn được");
console.log("PASS lịch sử phiên bản, thùng rác, giới hạn 30 bản và phân quyền");
process.exit(0);
