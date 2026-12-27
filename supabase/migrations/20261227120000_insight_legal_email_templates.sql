-- Mẫu email Insights và Legal Calendar được sửa chung một chỗ với email biểu mẫu (CMS > Automation).
-- Chỉ mở rộng danh sách khoá cho phép; giữ nguyên các mẫu đã lưu, quyền và RLS.
-- Thứ tự triển khai: migration này → insight-email, legal-calendar-email → form-email-admin.
begin;

alter table public.form_email_templates
  drop constraint if exists form_email_templates_template_key_check;

alter table public.form_email_templates
  add constraint form_email_templates_template_key_check
  check (template_key in ('career_receipt', 'contact_receipt', 'insight_article', 'legal_monthly'));

comment on table public.form_email_templates is
  'Admin-managed overrides for CMS emails: form receipts, Insights article and monthly legal calendar. Missing rows fall back to code defaults.';

commit;
