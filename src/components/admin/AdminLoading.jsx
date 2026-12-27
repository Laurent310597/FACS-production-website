/** Màn hình chờ khi mở CMS lần đầu; theo đúng tông Sáng/Tối đang chọn. */
export default function AdminLoading() {
  return (
    <div data-no-translate className="facs-cms facs-aurora flex min-h-screen items-center justify-center" role="status" aria-label="Đang mở CMS">
      <div className="h-9 w-9 animate-spin rounded-full border-2 border-electric/20 border-t-electric" />
    </div>
  );
}
