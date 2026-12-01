import { animate } from "framer-motion";

// Chuyển động "chất lỏng" cho chỉ báo trượt (vệt sáng header, khung chọn thanh trái):
// hai mép chạy bằng lò xo riêng – mép phía trước đi nhanh, mép phía sau đuổi theo chậm hơn →
// chỉ báo giãn ra khi di chuyển rồi co lại êm khi dừng. Lò xo giữ nguyên vận tốc khi đổi hướng giữa chừng,
// nên rê nhanh qua nhiều tab vẫn liền mạch, không giật.
// Mép trước: nhanh, dứt khoát. Mép sau: mềm, đuổi theo → giãn khi chạy, co lại êm khi tới nơi.
// Cả hai gần "tới hạn" (ít nảy) để nhịp chuyển động liền mạch, không rung khi rê nhanh.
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
