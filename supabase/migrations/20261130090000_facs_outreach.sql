-- FACS Outreach: email giới thiệu dịch vụ tới doanh nghiệp mới thành lập (CMS > Sales > Tiếp cận DN mới).
-- Dữ liệu doanh nghiệp do FACS mua từ nhà cung cấp dữ liệu và tải lên bằng file Excel/CSV.
-- Tuân thủ Nghị định 91/2020/NĐ-CP: nhãn [QC] ở tiêu đề, thông tin người quảng cáo, chức năng từ chối nhận,
-- mỗi doanh nghiệp chỉ nhận MỘT email đầu tiên (không phản hồi thì không gửi tiếp).
-- Không đụng tới bảng posts, insight email, AR hay form email hiện có.

create extension if not exists citext;

-- 1) Cài đặt chung (một dòng duy nhất): thông tin người quảng cáo, giới hạn gửi mỗi ngày.
create table if not exists public.outreach_settings (
  id smallint primary key default 1 check (id = 1),
  advertiser_name text not null default 'CÔNG TY TNHH FACS (VIỆT NAM)' check (char_length(advertiser_name) between 1 and 300),
  advertiser_address text not null default '' check (char_length(advertiser_address) <= 500),
  advertiser_phone text not null default '(+84) 972 798 424' check (char_length(advertiser_phone) <= 60),
  advertiser_website text not null default 'https://facs.vn' check (char_length(advertiser_website) <= 200),
  sender_name text not null default 'FACS Vietnam' check (char_length(sender_name) between 1 and 120),
  daily_limit integer not null default 80 check (daily_limit between 1 and 500),
  allow_personal_emails boolean not null default false,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);
insert into public.outreach_settings (id) values (1) on conflict (id) do nothing;

-- 2) Mẫu email (nhiều mẫu, chọn khi gửi).
create table if not exists public.outreach_templates (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 1 and 120),
  subject text not null check (char_length(subject) between 1 and 300),
  body_vi text not null check (char_length(body_vi) between 1 and 12000),
  body_en text not null default '' check (char_length(body_en) <= 12000),
  is_archived boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3) Mỗi lần tải file = một đợt nhập. Ghi rõ nguồn dữ liệu (nhà cung cấp, số hợp đồng) để chứng minh nguồn gốc hợp pháp.
create table if not exists public.outreach_import_batches (
  id uuid primary key default gen_random_uuid(),
  file_name text not null check (char_length(trim(file_name)) between 1 and 300),
  data_source text not null check (char_length(trim(data_source)) between 2 and 300),
  rows_received integer not null default 0,
  inserted integer not null default 0,
  duplicates integer not null default 0,
  imported_by uuid references auth.users(id) on delete set null,
  imported_at timestamptz not null default now()
);
create index if not exists outreach_import_batches_at_idx on public.outreach_import_batches (imported_at desc);

-- 4) Doanh nghiệp (lead). Một MST chỉ có một dòng.
create table if not exists public.outreach_leads (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid references public.outreach_import_batches(id) on delete set null,
  company_name text not null check (char_length(trim(company_name)) between 1 and 300),
  tax_code text check (char_length(tax_code) <= 30),
  tax_code_normalized text generated always as (regexp_replace(lower(coalesce(tax_code, '')), '[^a-z0-9]', '', 'g')) stored,
  founded_date date,
  representative text check (char_length(representative) <= 200),
  email citext,
  email_kind text not null default 'none' check (email_kind in ('business', 'personal', 'none')),
  phone text check (char_length(phone) <= 60),
  address text check (char_length(address) <= 500),
  province text check (char_length(province) <= 120),
  industry text check (char_length(industry) <= 500),
  status text not null default 'new' check (status in (
    'new',            -- chưa liên hệ
    'sending',        -- đang gửi (khóa)
    'contacted',      -- đã gửi email đầu tiên
    'failed',         -- gửi lỗi, có thể thử lại
    'skipped',        -- bỏ qua: email đã nhận thư ở công ty khác
    'replied',        -- khách phản hồi, quan tâm
    'not_interested', -- khách phản hồi, không quan tâm
    'unsubscribed',   -- khách bấm từ chối nhận
    'bounced'         -- email không tồn tại
  )),
  attempts integer not null default 0,
  claimed_at timestamptz,
  contacted_at timestamptz,
  last_template_id uuid references public.outreach_templates(id) on delete set null,
  last_message_id text,
  last_error text,
  notes text check (char_length(notes) <= 4000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists outreach_leads_tax_unique on public.outreach_leads (tax_code_normalized) where tax_code_normalized <> '';
create index if not exists outreach_leads_status_idx on public.outreach_leads (status, created_at desc);
create index if not exists outreach_leads_email_idx on public.outreach_leads (email);
create index if not exists outreach_leads_batch_idx on public.outreach_leads (batch_id);
create index if not exists outreach_leads_founded_idx on public.outreach_leads (founded_date desc);

-- 5) Danh sách chặn: email đã từ chối nhận / không tồn tại / FACS tự chặn (vd. khách hàng hiện tại). Không bao giờ gửi tới.
create table if not exists public.outreach_suppressions (
  email citext primary key,
  reason text not null check (reason in ('unsubscribed', 'bounced', 'manual')),
  source text check (char_length(source) <= 300),
  created_at timestamptz not null default now()
);

-- 6) Lịch sử gửi (giữ tiêu đề tối thiểu 180 ngày theo NĐ 91/2020).
create table if not exists public.outreach_sends (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references public.outreach_leads(id) on delete set null,
  template_id uuid references public.outreach_templates(id) on delete set null,
  delivery_type text not null default 'send' check (delivery_type in ('send', 'test', 'unsubscribe_confirm')),
  sender_email text not null,
  to_email text not null,
  subject text not null,
  status text not null check (status in ('sent', 'failed')),
  message_id text,
  error_message text,
  sent_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists outreach_sends_created_idx on public.outreach_sends (created_at desc);
create index if not exists outreach_sends_lead_idx on public.outreach_sends (lead_id);

create or replace function public.outreach_touch()
returns trigger language plpgsql set search_path = public as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
drop trigger if exists outreach_leads_touch on public.outreach_leads;
create trigger outreach_leads_touch before update on public.outreach_leads for each row execute function public.outreach_touch();
drop trigger if exists outreach_templates_touch on public.outreach_templates;
create trigger outreach_templates_touch before update on public.outreach_templates for each row execute function public.outreach_touch();

-- Quyền: quản trị viên đăng nhập chỉ ĐỌC (và xóa dòng chưa liên hệ). Mọi thay đổi khác đi qua Edge Function outreach-email (service_role).
alter table public.outreach_settings enable row level security;
alter table public.outreach_templates enable row level security;
alter table public.outreach_import_batches enable row level security;
alter table public.outreach_leads enable row level security;
alter table public.outreach_suppressions enable row level security;
alter table public.outreach_sends enable row level security;

grant all on public.outreach_settings, public.outreach_templates, public.outreach_import_batches,
  public.outreach_leads, public.outreach_suppressions, public.outreach_sends to service_role;
grant select on public.outreach_settings, public.outreach_templates, public.outreach_import_batches,
  public.outreach_leads, public.outreach_suppressions, public.outreach_sends to authenticated;
grant delete on public.outreach_leads to authenticated;

drop policy if exists "outreach_settings_read" on public.outreach_settings;
create policy "outreach_settings_read" on public.outreach_settings for select to authenticated using (true);
drop policy if exists "outreach_templates_read" on public.outreach_templates;
create policy "outreach_templates_read" on public.outreach_templates for select to authenticated using (true);
drop policy if exists "outreach_batches_read" on public.outreach_import_batches;
create policy "outreach_batches_read" on public.outreach_import_batches for select to authenticated using (true);
drop policy if exists "outreach_leads_read" on public.outreach_leads;
create policy "outreach_leads_read" on public.outreach_leads for select to authenticated using (true);
drop policy if exists "outreach_leads_delete_uncontacted" on public.outreach_leads;
create policy "outreach_leads_delete_uncontacted" on public.outreach_leads for delete to authenticated
  using (status in ('new', 'failed', 'skipped'));
drop policy if exists "outreach_suppressions_read" on public.outreach_suppressions;
create policy "outreach_suppressions_read" on public.outreach_suppressions for select to authenticated using (true);
drop policy if exists "outreach_sends_read" on public.outreach_sends;
create policy "outreach_sends_read" on public.outreach_sends for select to authenticated using (true);

-- Số email đã gửi thành công hôm nay (giờ Việt Nam), để áp giới hạn mỗi ngày.
create or replace function public.outreach_sent_today()
returns integer language sql stable security definer set search_path = public as $$
  select count(*)::integer
    from public.outreach_sends
   where delivery_type = 'send'
     and status = 'sent'
     and (created_at at time zone 'Asia/Ho_Chi_Minh')::date = (now() at time zone 'Asia/Ho_Chi_Minh')::date;
$$;
revoke all on function public.outreach_sent_today() from public, anon;
grant execute on function public.outreach_sent_today() to authenticated, service_role;

-- Nhận khóa các dòng để gửi (chống gửi trùng khi bấm 2 lần / 2 tab), đồng thời:
--   • dòng có email trong danh sách chặn → chuyển trạng thái tương ứng, không gửi;
--   • email đã nhận thư ở công ty khác (thường là email của đơn vị làm dịch vụ thành lập) → bỏ qua;
--   • email cá nhân (gmail, yahoo…) chỉ gửi khi Cài đặt cho phép;
--   • không vượt giới hạn gửi mỗi ngày;
--   • chỉ dòng "Chưa liên hệ" hoặc "Lỗi" — dòng đã liên hệ không bao giờ được gửi lại (NĐ 91: không phản hồi thì không gửi tiếp).
create or replace function public.outreach_claim_leads(p_ids uuid[])
returns setof public.outreach_leads
language plpgsql security definer set search_path = public as $$
declare
  v_limit integer;
  v_allow_personal boolean;
  v_remaining integer;
begin
  select daily_limit, allow_personal_emails into v_limit, v_allow_personal from public.outreach_settings where id = 1;
  v_limit := coalesce(v_limit, 80);
  v_allow_personal := coalesce(v_allow_personal, false);

  -- Dòng kẹt ở "đang gửi" quá 10 phút: chuyển sang lỗi, KHÔNG tự gửi lại (có thể email đã đi).
  update public.outreach_leads
     set status = 'failed',
         last_error = 'Gửi bị gián đoạn, không rõ email đã đi hay chưa. Kiểm tra Sent Items của hộp thư gửi trước khi thử lại.'
   where status = 'sending' and claimed_at < now() - interval '10 minutes';

  update public.outreach_leads l
     set status = case s.reason when 'unsubscribed' then 'unsubscribed' when 'bounced' then 'bounced' else 'skipped' end,
         last_error = case s.reason when 'manual' then 'Email nằm trong danh sách chặn.' else null end
    from public.outreach_suppressions s
   where l.id = any(p_ids) and l.status in ('new', 'failed') and l.email = s.email;

  update public.outreach_leads l
     set status = 'skipped',
         last_error = 'Email này đã nhận thư ở công ty khác: ' || o.company_name
    from public.outreach_leads o
   where l.id = any(p_ids) and l.status in ('new', 'failed')
     and o.id <> l.id and o.email = l.email
     and o.status in ('sending', 'contacted', 'replied', 'not_interested', 'unsubscribed', 'bounced');

  v_remaining := greatest(v_limit - public.outreach_sent_today(), 0);
  if v_remaining = 0 then return; end if;

  return query
  update public.outreach_leads r
     set status = 'sending', claimed_at = now(), attempts = r.attempts + 1, last_error = null
   where r.id in (
     select x.id from public.outreach_leads x
      where x.id = any(p_ids)
        and x.status in ('new', 'failed')
        and x.email is not null
        and (x.email_kind = 'business' or (v_allow_personal and x.email_kind = 'personal'))
      order by x.created_at
      limit least(25, v_remaining)
      for update skip locked
   )
  returning r.*;
end;
$$;
revoke all on function public.outreach_claim_leads(uuid[]) from public, anon, authenticated;
grant execute on function public.outreach_claim_leads(uuid[]) to service_role;

-- Nhập một lô doanh nghiệp: bỏ qua MST đã có (không ghi đè trạng thái liên hệ cũ).
create or replace function public.outreach_import_leads(p_batch_id uuid, p_rows jsonb)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_received integer;
  v_inserted integer;
begin
  if jsonb_typeof(p_rows) <> 'array' then raise exception 'Rows must be a JSON array'; end if;
  v_received := jsonb_array_length(p_rows);
  if v_received < 1 or v_received > 1000 then raise exception 'Each chunk must contain between 1 and 1000 rows'; end if;

  with src as (
    select distinct on (coalesce(nullif(regexp_replace(lower(coalesce(r ->> 'tax_code', '')), '[^a-z0-9]', '', 'g'), ''), gen_random_uuid()::text))
           r
      from jsonb_array_elements(p_rows) as r
  ), ins as (
    insert into public.outreach_leads (batch_id, company_name, tax_code, founded_date, representative, email, email_kind, phone, address, province, industry)
    select p_batch_id,
           left(trim(r ->> 'company_name'), 300),
           nullif(left(trim(coalesce(r ->> 'tax_code', '')), 30), ''),
           nullif(r ->> 'founded_date', '')::date,
           nullif(left(trim(coalesce(r ->> 'representative', '')), 200), ''),
           nullif(lower(trim(coalesce(r ->> 'email', ''))), ''),
           coalesce(nullif(r ->> 'email_kind', ''), 'none'),
           nullif(left(trim(coalesce(r ->> 'phone', '')), 60), ''),
           nullif(left(trim(coalesce(r ->> 'address', '')), 500), ''),
           nullif(left(trim(coalesce(r ->> 'province', '')), 120), ''),
           nullif(left(trim(coalesce(r ->> 'industry', '')), 500), '')
      from src
    on conflict (tax_code_normalized) where tax_code_normalized <> '' do nothing
    returning 1
  )
  select count(*)::integer into v_inserted from ins;

  update public.outreach_import_batches
     set rows_received = rows_received + v_received,
         inserted = inserted + v_inserted,
         duplicates = duplicates + (v_received - v_inserted)
   where id = p_batch_id;

  return jsonb_build_object('received', v_received, 'inserted', v_inserted, 'duplicates', v_received - v_inserted);
end;
$$;
revoke all on function public.outreach_import_leads(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.outreach_import_leads(uuid, jsonb) to service_role;

comment on table public.outreach_leads is 'Doanh nghiệp mới thành lập (dữ liệu mua) để gửi email giới thiệu (CMS > Sales > Tiếp cận DN mới).';
comment on table public.outreach_suppressions is 'Email không bao giờ được gửi: đã từ chối nhận, không tồn tại, hoặc FACS chặn thủ công.';
comment on table public.outreach_sends is 'Nhật ký từng email đã gửi/lỗi; giữ tiêu đề tối thiểu 180 ngày theo NĐ 91/2020.';
notify pgrst, 'reload schema';
