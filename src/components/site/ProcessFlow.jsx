import { useState } from "react";
import { motion } from "framer-motion";
import { Check, Layers, RefreshCw, ScanSearch, TrendingUp } from "lucide-react";

// Quy trình 3 bước (trang Dịch vụ). Khi cuộn tới: đường nối được vẽ dần từ bước 1 → 3,
// từng bước bật lên theo nhịp, rồi một vệt sáng chạy dọc đường nối (gợi dòng công việc liên tục).
// Toàn bộ chuyển động do CSS điều khiển qua `data-in`, tự tắt khi người dùng bật giảm chuyển động.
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

export default function ProcessFlow({ isVi }) {
  const [shown, setShown] = useState(false);

  return (
    <motion.div
      className="svc-flow"
      data-in={shown ? "true" : "false"}
      viewport={{ once: true, amount: 0.3 }}
      onViewportEnter={() => setShown(true)}
    >
      <div className="svc-flow__track">
        <span className="svc-flow__rail" aria-hidden="true">
          <span className="svc-flow__fill" />
          <span className="svc-flow__comet" />
        </span>
        <span className="svc-flow__cap" aria-hidden="true">
          <RefreshCw size={16} strokeWidth={2} />
        </span>

        <ol className="svc-flow__steps">

        {STEPS.map(({ Icon, ...step }, i) => (
          <li key={step.title} className="svc-flow__step" style={{ "--i": i }}>
            <span className="svc-flow__node" aria-hidden="true">
              <Icon size={24} strokeWidth={1.8} />
              <span className="svc-flow__no">{i + 1}</span>
            </span>
            <span className="svc-flow__stem" aria-hidden="true" />
            <div className="svc-flow__panel">
              <h3 className="svc-flow__title">{isVi ? step.titleVi : step.title}</h3>
              <p className="svc-flow__desc">{isVi ? step.descVi : step.desc}</p>
              <ul className="svc-flow__outs" aria-label={isVi ? "Kết quả bàn giao" : "Deliverables"}>
                {(isVi ? step.outputsVi : step.outputs).map((item) => (
                  <li key={item}>
                    <Check size={15} strokeWidth={2.4} aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </li>
        ))}
        </ol>
      </div>

      <p className="svc-flow__loop">
        <RefreshCw size={16} aria-hidden="true" />
        {isVi
          ? "Chu trình được lặp lại định kỳ để hệ thống luôn theo kịp tốc độ tăng trưởng của doanh nghiệp."
          : "The cycle repeats periodically so your systems keep pace as the business grows."}
      </p>
    </motion.div>
  );
}
