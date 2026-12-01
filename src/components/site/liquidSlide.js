import { animate } from "framer-motion";

// Chuyển động "chất lỏng" cho chỉ báo trượt (vệt sáng header, khung chọn thanh trái):
// hai mép chạy bằng lò xo riêng – mép phía trước đi nhanh, mép phía sau đuổi theo chậm hơn →
// chỉ báo giãn ra khi di chuyển rồi co lại êm khi dừng. Lò xo giữ nguyên vận tốc khi đổi hướng giữa chừng,
// nên rê nhanh qua nhiều tab vẫn liền mạch, không giật.
const LEAD = { type: "spring", stiffness: 420, damping: 34, mass: 0.7, restDelta: 0.1 };
const TRAIL = { type: "spring", stiffness: 190, damping: 24, mass: 0.9, restDelta: 0.1 };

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
