import { motion } from "framer-motion";

const EASE_CURTAIN = [0.76, 0, 0.24, 1];

// Chuyển trang êm: mờ dần + trượt rất nhẹ (không dùng làm mờ ảnh – nặng máy và gây giật trên trang dài).
// Màn che (Interactive Hero): khi rời trang, một lớp màu FACS kéo lên phủ màn hình; trang mới mở ra khi màn che rút lên trên.
// Màn che nằm ngoài khối có transform để "position: fixed" bám đúng cửa sổ.
export default function PageTransition({ children }) {
  return (
    <>
      <motion.div
        className="ih-curtain"
        aria-hidden="true"
        initial={{ scaleY: 1, originY: 0 }}
        animate={{ scaleY: 0, originY: 0, transition: { scaleY: { duration: 0.6, ease: EASE_CURTAIN, delay: 0.05 }, originY: { duration: 0 } } }}
        exit={{ scaleY: 1, originY: 1, transition: { scaleY: { duration: 0.45, ease: EASE_CURTAIN }, originY: { duration: 0 } } }}
      />
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] } }}
        exit={{ opacity: 0, y: -8, transition: { duration: 0.22, ease: [0.4, 0, 1, 1] } }}
        style={{ willChange: "opacity, transform" }}
      >
        {children}
      </motion.div>
    </>
  );
}
