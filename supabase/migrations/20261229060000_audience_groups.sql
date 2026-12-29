-- Nhóm khách hàng nhận email (khách của FACS, khách tiềm năng, đối tượng khác…).
-- Chỉ thêm mới: không đổi khách nào đang nhận email và không đổi các hàm gửi email.
begin;
set local lock_timeout = '5s';

create table public.insight_email_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (name = btrim(name) and char_length(name) between 1 and 60),
  sort_order integer not null default 100,
  created_at timestamptz not null default now()
);
create unique index insight_email_groups_name_idx on public.insight_email_groups (lower(name));

alter table public.insight_email_groups enable row level security;
revoke all on public.insight_email_groups from public, anon, authenticated;
grant select, insert, update, delete on public.insight_email_groups to authenticated;
create policy "Admins manage audience groups" on public.insight_email_groups for all to authenticated
  using ((select public.is_cms_admin())) with check ((select public.is_cms_admin()));

insert into public.insight_email_groups (name, sort_order) values
  ('Khách của FACS', 10), ('Khách tiềm năng', 20), ('Đối tượng khác', 30);

-- Mỗi khách thuộc tối đa một nhóm. Xoá nhóm thì khách trở về "Chưa phân nhóm", không bị xoá.
alter table public.insight_email_audience
  add column group_id uuid references public.insight_email_groups (id) on delete set null;
create index insight_email_audience_group_idx on public.insight_email_audience (group_id);

commit;
