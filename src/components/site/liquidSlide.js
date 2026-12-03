import { animate } from "framer-motion";

// Chuyển động "chất lỏng" cho chỉ báo trượt (vệt sáng header, khung chọn thanh trái): hai mép chạy bằng
// lò xo riêng – mép phía trước nhanh, dứt khoát; mép phía sau mềm, đuổi theo → chỉ báo giãn ra khi di chuyển
// rồi co lại êm khi tới nơi. Lò xo giữ vận tốc khi đổi đích giữa chừng nên rê nhanh qua nhiều mục vẫn liền mạch.
// Cả hai gần "tới hạn" (ít nảy) để nhịp đều, không rung.
const LEAD = { type: "spring", stiffness: 520, damping: 46, mass: 0.7, restDelta: 0.2, restSpeed: 2 };
const TRAIL = { type: "spring", stiffness: 150, damping: 22, mass: 0.9, restDelta: 0.2, restSpeed: 2 };

export const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/**
 * start/end: motion value của mép đầu (trái/trên) và mép cuối (phải/dưới).
 * Trả về hàm dừng mọi chuyển động đang chạy.
 */
export function slideEdges(start, end, toStart, toEnd, { instant = false } = {}) {
  if (instant || prefersReducedMotion()) {
    start.stop();
    end.stop();
    start.jump(toStart);
    end.jump(toEnd);
    return () => {};
  }
  const forward = toStart > start.get();
  const a = animate(start, toStart, forward ? TRAIL : LEAD);
  const b = animate(end, toEnd, forward ? LEAD : TRAIL);
  return () => {
    a.stop();
    b.stop();
  };
}
