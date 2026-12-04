-- Siết quyền cơ sở dữ liệu CMS. Chỉ thu hẹp quyền, không sửa hay xóa dữ liệu.
-- Cuối file có phần tự kiểm tra: sai một điểm là toàn bộ thay đổi tự hủy.
set local lock_timeout = '5s';

-- 1. Dữ liệu email tiếp cận khách: chỉ quản trị CMS đọc và xóa được.
alter policy outreach_settings_read on public.outreach_settings using ((select public.is_cms_admin()));
alter policy outreach_templates_read on public.outreach_templates using ((select public.is_cms_admin()));
alter policy outreach_batches_read on public.outreach_import_batches using ((select public.is_cms_admin()));
alter policy outreach_suppressions_read on public.outreach_suppressions using ((select public.is_cms_admin()));
alter policy outreach_sends_read on public.outreach_sends using ((select public.is_cms_admin()));
alter policy outreach_leads_read on public.outreach_leads using ((select public.is_cms_admin()));
alter policy outreach_leads_delete_uncontacted on public.outreach_leads
  using ((select public.is_cms_admin()) and status = any (array['new', 'failed', 'skipped']));

-- 2. Bỏ các quyền website không dùng tới (xóa trắng bảng, gắn trigger, tham chiếu), cả bảng tạo sau này.
revoke truncate, trigger, references on all tables in schema public from anon, authenticated;
alter default privileges in schema public revoke truncate, trigger, references on tables from anon, authenticated;

-- 3. Hàm nội bộ không cho gọi từ bên ngoài.
do $$
begin
  if to_regprocedure('public.rls_auto_enable()') is not null then
    revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
  end if;
  if to_regprocedure('public.capture_legal_ai_document_version()') is not null then
    revoke execute on function public.capture_legal_ai_document_version() from public, anon, authenticated;
  end if;
end $$;

-- 4. Cho các hàm máy chủ đọc danh sách quản trị. Phần kiểm tra quản trị trong các hàm cần quyền này; thiếu nó thì mọi quản trị đều bị từ chối.
grant select on public.cms_admins to service_role;

-- 5. Tự kiểm tra.
do $$
declare
  t text;
  admin_id uuid;
  expected bigint;
  seen bigint;
  before_leads bigint;
begin
  if exists (
    select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace, unnest(array['anon', 'authenticated']) r
    where n.nspname = 'public' and c.relkind in ('r', 'p')
      and has_table_privilege(r, c.oid, 'TRUNCATE, TRIGGER, REFERENCES')
  ) then raise exception 'KIEM TRA: van con quyen thua'; end if;
  if not has_table_privilege('service_role', 'public.cms_admins', 'SELECT') then raise exception 'KIEM TRA: ham may chu chua doc duoc danh sach quan tri'; end if;

  select user_id into admin_id from public.cms_admins limit 1;
  if admin_id is null then raise exception 'KIEM TRA: khong co quan tri nao'; end if;

  foreach t in array array['outreach_settings', 'outreach_templates', 'outreach_import_batches', 'outreach_suppressions', 'outreach_sends', 'outreach_leads'] loop
    execute format('select count(*) from public.%I', t) into expected;

    -- Quản trị vẫn thấy đủ.
    perform set_config('request.jwt.claims', json_build_object('sub', admin_id, 'role', 'authenticated')::text, true);
    perform set_config('request.jwt.claim.sub', admin_id::text, true);
    set local role authenticated;
    execute format('select count(*) from public.%I', t) into seen;
    reset role;
    if seen <> expected then raise exception 'KIEM TRA: quan tri doc % thay %/%', t, seen, expected; end if;

    -- Người đăng nhập nhưng không phải quản trị thì không thấy gì.
    perform set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-4000-8000-000000000000', 'role', 'authenticated')::text, true);
    perform set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000000', true);
    set local role authenticated;
    execute format('select count(*) from public.%I', t) into seen;
    reset role;
    if seen <> 0 then raise exception 'KIEM TRA: nguoi thuong van doc duoc %', t; end if;
  end loop;

  perform set_config('request.jwt.claims', '', true);
  perform set_config('request.jwt.claim.sub', '', true);

  -- Khách xem website vẫn đọc được bài đã đăng và danh thiếp.
  set local role anon;
  perform 1 from public.posts where status = 'published' limit 1;
  perform 1 from public.job_posts where status = 'published' limit 1;
  reset role;
end $$;
