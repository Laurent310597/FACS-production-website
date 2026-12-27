// Trạng thái xử lý hồ sơ và yêu cầu liên hệ, xếp theo đúng thứ tự quy trình.
export const applicationStatuses = {
  new: "Mới",
  reviewing: "Đang xem xét",
  contacted: "Đã liên hệ",
  interview: "Phỏng vấn",
  hired: "Đã tuyển",
  rejected: "Không phù hợp",
  closed: "Đã đóng",
};

export const inquiryStatuses = { new: "Mới", in_progress: "Đang xử lý", replied: "Đã phản hồi", closed: "Đã đóng", spam: "Spam" };

/** Kết quả hai email tự động (báo nội bộ + xác nhận cho người gửi) của các biểu mẫu. */
export function formEmailResults(rows) {
  const all = rows.flatMap((row) => [row.internal_email_status, row.receipt_email_status]);
  return {
    sent: all.filter((status) => status === "sent").length,
    waiting: all.filter((status) => status === "pending" || status === "processing").length,
    failed: all.filter((status) => status === "failed").length,
  };
}

export const hasFailedEmail = (row) => row.internal_email_status === "failed" || row.receipt_email_status === "failed";
