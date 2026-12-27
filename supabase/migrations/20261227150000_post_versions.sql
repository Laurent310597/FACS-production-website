-- Lịch sử phiên bản và thùng rác cho bài viết Insights.
-- Mỗi lần nội dung bài thay đổi hoặc bài bị xoá, cơ sở dữ liệu tự giữ lại bản ngay trước đó.
-- Chỉ thêm mới: không đổi bảng posts, quyền đọc bài hay luồng gửi email.
begin;

create table public.post_versions (
  id bigint generated always as identity primary key,
  -- Cố ý không tạo khoá ngoại: bản lưu phải còn lại sau khi bài bị xoá.
  post_id uuid not null,
  kind text not null check (kind in ('update', 'delete')),
  snapshot jsonb not null,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);
create index post_versions_post_idx on public.post_versions (post_id, id desc);
create index post_versions_deleted_idx on public.post_versions (id desc) where kind = 'delete';

alter table public.post_versions enable row level security;
revoke all on public.post_versions from public, anon, authenticated;
grant select, delete on public.post_versions to authenticated;
create policy "Admins read post versions" on public.post_versions for select to authenticated using ((select public.is_cms_admin()));
create policy "Admins purge post versions" on public.post_versions for delete to authenticated using ((select public.is_cms_admin()));

create or replace function facs_internal.keep_post_version()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  -- Trạng thái email và mốc thời gian đổi liên tục khi gửi thư, không phải nội dung nên không tính là phiên bản mới.
  ignored text[] := array(select key from jsonb_object_keys(to_jsonb(old)) as key where key like 'email\_%' or key in ('updated_at', 'created_by'));
  before jsonb := to_jsonb(old) - ignored;
begin
  if tg_op = 'UPDATE' then
    if before is not distinct from (to_jsonb(new) - ignored) then return null; end if;
    insert into public.post_versions (post_id, kind, snapshot) values (old.id, 'update', before);
  else
    insert into public.post_versions (post_id, kind, snapshot) values (old.id, 'delete', before);
  end if;
  -- Giữ 30 bản gần nhất của mỗi bài.
  delete from public.post_versions where post_id = old.id
    and id not in (select v.id from public.post_versions v where v.post_id = old.id order by v.id desc limit 30);
  return null;
end; $$;
revoke all on function facs_internal.keep_post_version() from public, anon, authenticated;

create trigger keep_post_version after update or delete on public.posts
  for each row execute function facs_internal.keep_post_version();

commit;
