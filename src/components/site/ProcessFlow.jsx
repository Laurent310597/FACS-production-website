import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Check, Layers, RefreshCw, ScanSearch, TrendingUp } from "lucide-react";

// Quy trình 3 bước dạng "trình chiếu" tương tác: trục trên có 3 mốc và thanh tiến trình chạy theo
// thời gian; khung lớn bên dưới hiển thị bước đang chọn với hình minh họa động riêng từng bước.
// Tự chuyển bước (vòng lặp 1 → 2 → 3 → 1), dừng khi người dùng rê chuột / bấm / dùng phím mũi tên.
const STEPS = [
  {
    Icon: ScanSearch,
    title: "Assessment",
    titleVi: "Đánh giá",
    desc: "Analyze enterprise operations, compliance status and organizational structure.",
    descVi: "Phân tích hoạt động doanh nghiệp, tình trạng tuân thủ và cấu trúc tổ chức.",
    outputs: ["Current-state review", "Compliance risk map", "Priority roadmap"],
    outputsVi: ["Rà soát hiện trạng", "Bản đồ rủi ro tuân thủ", "Lộ trình ưu tiên"],
  },
  {
    Icon: Layers,
    title: "Implementation",
    titleVi: "Triển khai",
    desc: "Build scalable accounting, taxation and governance systems.",
    descVi: "Xây dựng hệ thống kế toán, thuế và quản trị có khả năng mở rộng.",
    outputs: ["Standardized processes", "Complete books and records", "Systems set-up"],
    outputsVi: ["Chuẩn hóa quy trình", "Hoàn thiện sổ sách, hồ sơ", "Thiết lập hệ thống"],
  },
  {
    Icon: TrendingUp,
    title: "Optimization",
    titleVi: "Tối ưu hóa",
    desc: "Continuously improve efficiency, transparency and operational performance.",
    descVi: "Liên tục cải thiện hiệu quả, tính minh bạch và hiệu suất vận hành.",
    outputs: ["Periodic reporting", "Performance tracking", "Continuous improvement"],
    outputsVi: ["Báo cáo định kỳ", "Theo dõi hiệu quả", "Cải tiến liên tục"],
  },
];
const STEP_MS = 6500;

// Hình minh họa động cho từng bước (SVG + CSS, cùng bảng màu website).
function Illustration({ index }) {
  if (index === 0) {
    return (
      <svg viewBox="0 0 320 220" className="pf-art pf-art--scan" aria-hidden="true">
        <rect x="70" y="22" width="150" height="180" rx="14" className="pf-paper" />
        {[0, 1, 2, 3, 4, 5, 6].map((r) => (
          <rect key={r} x="92" y={48 + r * 20} width={r % 3 === 2 ? 70 : 106} height="7" rx="3.5" className="pf-line" style={{ "--r": r }} />
        ))}
        <circle cx="236" cy="70" r="7" className="pf-flag" style={{ "--r": 0 }} />
        <circle cx="236" cy="130" r="7" className="pf-flag" style={{ "--r": 1 }} />
        <g className="pf-lens">
          <circle cx="0" cy="0" r="30" className="pf-lens-glass" />
          <line x1="21" y1="21" x2="44" y2="44" className="pf-lens-handle" />
        </g>
      </svg>
    );
  }
  if (index === 1) {
    return (
      <svg viewBox="0 0 320 220" className="pf-art pf-art--stack" aria-hidden="true">
        {[0, 1, 2].map((l) => (
          <g key={l} className="pf-layer" style={{ "--l": l }}>
            <path d="M160 0 L250 40 L160 80 L70 40 Z" transform={`translate(0 ${120 - l * 42})`} className="pf-plate" />
            <path d="M70 40 L70 52 L160 92 L160 80 Z M250 40 L250 52 L160 92 L160 80 Z" transform={`translate(0 ${120 - l * 42})`} className="pf-plate-side" />
          </g>
        ))}
        <path d="M262 62 C 292 90, 292 150, 262 176" className="pf-link" />
        <circle cx="262" cy="62" r="5" className="pf-node" />
        <circle cx="262" cy="176" r="5" className="pf-node" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 320 220" className="pf-art pf-art--grow" aria-hidden="true">
      <line x1="40" y1="190" x2="290" y2="190" className="pf-axis" />
      {[0, 1, 2, 3, 4].map((b) => (
        <rect key={b} x={58 + b * 46} y={190 - (40 + b * 26)} width="26" height={40 + b * 26} rx="6" className="pf-bar" style={{ "--b": b }} />
      ))}
      <path d="M52 160 C 100 150, 120 128, 160 112 S 240 70, 284 40" className="pf-trend" />
      <circle cx="284" cy="40" r="7" className="pf-peak" />
    </svg>
  );
}

export default function ProcessFlow({ isVi }) {
  const reduce = useReducedMotion();
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [inView, setInView] = useState(false);
  const [cycle, setCycle] = useState(0); // số lần quay về bước 1 (xoay biểu tượng vòng lặp)
  const tabRefs = useRef([]);
  const running = inView && !paused && !reduce;

  useEffect(() => {
    if (!running) return undefined;
    const t = setTimeout(() => {
      const next = (active + 1) % STEPS.length;
      if (next === 0) setCycle((c) => c + 1);
      setActive(next);
    }, STEP_MS);
    return () => clearTimeout(t);
  }, [running, active]);

  const go = (i) => {
    if (i === 0 && active === STEPS.length - 1) setCycle((c) => c + 1);
    setActive(i);
    setPaused(true);
  };
  const onKeyDown = (event) => {
    const delta = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!delta) return;
    event.preventDefault();
    const next = (active + delta + STEPS.length) % STEPS.length;
    go(next);
    tabRefs.current[next]?.focus();
  };

  const step = STEPS[active];

  return (
    <motion.div
      className="pf"
      data-running={running ? "true" : "false"}
      viewport={{ amount: 0.35 }}
      onViewportEnter={() => setInView(true)}
      onViewportLeave={() => setInView(false)}
      onPointerEnter={(event) => event.pointerType === "mouse" && setPaused(true)}
      onPointerLeave={(event) => event.pointerType === "mouse" && setPaused(false)}
    >
      <div className="pf-rail" role="tablist" aria-label={isVi ? "Các bước quy trình" : "Process steps"} onKeyDown={onKeyDown}>
        <span className="pf-rail__track" aria-hidden="true">
          <span className="pf-rail__fill" style={{ "--p": active / (STEPS.length - 1) }} />
        </span>
        {STEPS.map(({ Icon, ...s }, i) => (
          <button
            key={s.title}
            ref={(el) => (tabRefs.current[i] = el)}
            type="button"
            role="tab"
            aria-selected={i === active}
            tabIndex={i === active ? 0 : -1}
            className={`pf-tab${i === active ? " is-active" : ""}${i < active ? " is-done" : ""}`}
            onClick={() => go(i)}
          >
            <span className="pf-tab__node">
              <Icon size={22} strokeWidth={1.8} />
              <span className="pf-tab__no">{i + 1}</span>
              {i === active && <span key={`${active}-${cycle}`} className="pf-tab__timer" aria-hidden="true" />}
            </span>
            <span className="pf-tab__label">{isVi ? s.titleVi : s.title}</span>
          </button>
        ))}
        <span className="pf-rail__loop" aria-hidden="true" style={{ "--turns": cycle }}>
          <RefreshCw size={16} />
        </span>
      </div>

      <div className="pf-stage site-card" role="tabpanel" aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={active}
            className="pf-stage__inner"
            initial={reduce ? false : { opacity: 0, x: 28 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reduce ? undefined : { opacity: 0, x: -28 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="pf-stage__art">
              <Illustration index={active} />
            </div>
            <div className="pf-stage__body">
              <div className="pf-stage__step">{isVi ? `Bước ${active + 1}/${STEPS.length}` : `Step ${active + 1} of ${STEPS.length}`}</div>
              <h3 className="pf-stage__title">{isVi ? step.titleVi : step.title}</h3>
              <p className="pf-stage__desc">{isVi ? step.descVi : step.desc}</p>
              <div className="pf-stage__outs-title">{isVi ? "Kết quả bàn giao" : "What you receive"}</div>
              <ul className="pf-stage__outs">
                {(isVi ? step.outputsVi : step.outputs).map((item, j) => (
                  <li key={item} style={{ "--j": j }}>
                    <Check size={15} strokeWidth={2.6} aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
              <button type="button" className="pf-stage__next" onClick={() => go((active + 1) % STEPS.length)}>
                {active === STEPS.length - 1 ? (isVi ? "Quay lại bước đầu" : "Back to the start") : isVi ? "Bước tiếp theo" : "Next step"}
                {active === STEPS.length - 1 ? <RefreshCw size={16} /> : <ArrowRight size={16} />}
              </button>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      <p className="pf-loop">
        <RefreshCw size={16} aria-hidden="true" />
        {isVi
          ? "Chu trình được lặp lại định kỳ để hệ thống luôn theo kịp tốc độ tăng trưởng của doanh nghiệp."
          : "The cycle repeats periodically so your systems keep pace as the business grows."}
      </p>
    </motion.div>
  );
}
