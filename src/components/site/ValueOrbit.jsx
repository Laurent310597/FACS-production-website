import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Award, BadgeCheck, HeartHandshake, ShieldCheck, SlidersHorizontal, Timer, Wallet, Zap } from "lucide-react";

// 8 giá trị cốt lõi xếp thành một "quỹ đạo" quanh lõi FACS. Giá trị đang chọn sáng lên, đường nối
// tới lõi chạy sáng và lõi hiển thị phần diễn giải. Tự chuyển giá trị mỗi vài giây cho tới khi người
// dùng rê chuột / bấm / dùng bàn phím. Màn nhỏ: lưới 2 cột + khung diễn giải.
const VALUES = [
  { icon: BadgeCheck, en: "Accuracy and Integrity", vi: "Chính xác và chính trực", descEn: "Figures are checked carefully and our advice stays objective and honest.", descVi: "Số liệu được kiểm tra kỹ lưỡng, ý kiến tư vấn khách quan và trung thực." },
  { icon: ShieldCheck, en: "Compliance and Transparency", vi: "Tuân thủ và minh bạch", descEn: "Work follows current regulations, with clear records and fees from the outset.", descVi: "Mọi công việc tuân thủ quy định hiện hành, hồ sơ và phí dịch vụ rõ ràng ngay từ đầu." },
  { icon: Timer, en: "Timely and Responsive Execution", vi: "Triển khai kịp thời và linh hoạt", descEn: "On time for every filing and reporting deadline, and quick to respond when issues arise.", descVi: "Đúng hạn với mọi mốc kê khai, báo cáo và phản hồi nhanh khi có vấn đề phát sinh." },
  { icon: Award, en: "Professional and Optimized Delivery", vi: "Cung cấp dịch vụ chuyên nghiệp và tối ưu", descEn: "Standardized processes keep the work consistent and save your team time.", descVi: "Quy trình chuẩn hóa giúp công việc nhất quán và tiết kiệm thời gian cho đội ngũ của bạn." },
  { icon: HeartHandshake, en: "Client Partnership and Care", vi: "Đồng hành và chăm sóc khách hàng", descEn: "A dedicated contact who follows your business through every stage.", descVi: "Một đầu mối phụ trách theo sát doanh nghiệp qua từng giai đoạn phát triển." },
  { icon: Wallet, en: "Practical and Cost-Effective Solutions", vi: "Giải pháp thực tiễn và hiệu quả chi phí", descEn: "Recommendations sized to your scale and budget, putting what adds value now first.", descVi: "Đề xuất phù hợp quy mô và ngân sách, ưu tiên những việc tạo ra giá trị ngay." },
  { icon: Zap, en: "Dedicated and Dynamic Service Mindset", vi: "Tinh thần phục vụ tận tâm và năng động", descEn: "We raise risks and opportunities proactively, without waiting to be asked.", descVi: "Chủ động nêu rủi ro và cơ hội, không chờ doanh nghiệp phải hỏi." },
  { icon: SlidersHorizontal, en: "Personalized and Simplified Implementation", vi: "Triển khai cá nhân hóa và đơn giản hóa", descEn: "Solutions tailored to you and explained simply so your team can apply them right away.", descVi: "Giải pháp thiết kế riêng, trình bày dễ hiểu để đội ngũ áp dụng được ngay." },
];
const N = VALUES.length;
const CYCLE_MS = 3600;

export default function ValueOrbit({ isVi }) {
  const reduce = useReducedMotion();
  // `step` tăng dần (không quay về 0) để vệt quét luôn xoay theo chiều ngắn nhất.
  const [step, setStep] = useState(0);
  const [paused, setPaused] = useState(false);
  const [inView, setInView] = useState(false);
  const [seen, setSeen] = useState(false);
  const nodeRefs = useRef([]);

  useEffect(() => {
    if (paused || !inView || reduce) return undefined;
    const t = setInterval(() => setStep((v) => v + 1), CYCLE_MS);
    return () => clearInterval(t);
  }, [paused, inView, reduce]);

  const active = ((step % N) + N) % N;
  const choose = (i) => {
    setStep((v) => {
      const cur = ((v % N) + N) % N;
      let delta = (i - cur + N) % N;
      if (delta > N / 2) delta -= N;
      return v + delta;
    });
    setPaused(true);
  };
  const onKeyDown = (event) => {
    const delta = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!delta) return;
    event.preventDefault();
    const next = (active + delta + N) % N;
    choose(next);
    nodeRefs.current[next]?.focus();
  };

  const value = VALUES[active];
  const R = 38; // bán kính quỹ đạo, % chiều cao khung (khung tỉ lệ 2:1)
  const ActiveIcon = value.icon;
  // Góc của giá trị i trên quỹ đạo (bắt đầu ở đỉnh, theo chiều kim đồng hồ).
  const angleOf = (i) => -90 + (360 / N) * i;

  return (
    <motion.div
      className="val-orbit site-card"
      viewport={{ amount: 0.35 }}
      onViewportEnter={() => {
        setInView(true);
        setSeen(true);
      }}
      data-in={seen || reduce ? "true" : "false"}
      onViewportLeave={() => setInView(false)}
      onPointerLeave={() => setPaused(false)}
    >
      <div className="val-orbit__stage">
        <svg className="val-orbit__lines" viewBox="0 0 200 100" aria-hidden="true">
          <circle cx="100" cy="50" r={R} className="val-orbit__ring" />
          <circle cx="100" cy="50" r={R * 0.74} className="val-orbit__ring val-orbit__ring--inner" />
          {VALUES.map((item, i) => {
            const a = (angleOf(i) * Math.PI) / 180;
            return <line key={item.en} x1={100 + R * 0.74 * Math.cos(a)} y1={50 + R * 0.74 * Math.sin(a)} x2={100 + R * Math.cos(a)} y2={50 + R * Math.sin(a)} className={`val-orbit__spoke${i === active ? " is-active" : ""}`} />;
          })}
        </svg>
        <motion.span className="val-orbit__sweep" aria-hidden="true" initial={false} animate={{ rotate: step * (360 / N) }} transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 60, damping: 16 }} />

        <div className="val-orbit__core" aria-live="polite">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={active}
              className="val-orbit__core-inner"
              initial={reduce ? false : { opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={reduce ? undefined : { opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            >
              <span className="val-orbit__core-icon"><ActiveIcon size={26} strokeWidth={1.8} /></span>
              <h3 className="val-orbit__core-title">{isVi ? value.vi : value.en}</h3>
              <p className="val-orbit__core-desc">{isVi ? value.descVi : value.descEn}</p>
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="val-orbit__nodes" role="tablist" aria-label={isVi ? "Giá trị cốt lõi" : "Core values"} onKeyDown={onKeyDown}>
          {VALUES.map((item, i) => {
            const Icon = item.icon;
            const a = (angleOf(i) * Math.PI) / 180;
            return (
              <button
                key={item.en}
                ref={(el) => (nodeRefs.current[i] = el)}
                type="button"
                role="tab"
                aria-selected={i === active}
                tabIndex={i === active ? 0 : -1}
                className={`val-orbit__node${i === active ? " is-active" : ""}`}
                style={{ "--x": `${50 + (R / 2) * Math.cos(a)}%`, "--y": `${50 + R * Math.sin(a)}%`, "--i": i }}
                data-side={Math.cos(a) < -0.2 ? "left" : "right"}
                onPointerEnter={() => choose(i)}
                onFocus={() => choose(i)}
                onClick={() => choose(i)}
              >
                <span className="val-orbit__dot"><Icon size={18} strokeWidth={1.9} /></span>
                <span className="val-orbit__label">{isVi ? item.vi : item.en}</span>
              </button>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
}
