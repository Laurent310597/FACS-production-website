-- Edge function email-unsubscribe chỉ được đổi trạng thái nhận email, không đổi được địa chỉ hay thông tin khác của khách.
grant update (status, unsubscribed_at) on public.insight_email_audience to service_role;
