import { Fragment } from "react";

const NBSP = " ";

// Giữ các âm tiết tiếng Việt đi theo cặp (từ ghép) để không bị tách lẻ khi xuống dòng:
// ≤ 3 âm tiết → giữ trọn một dòng; nhiều hơn → ghép từng cặp ("Thương mại | điện tử").
function keepPairs(text) {
  const words = text.split(" ").filter(Boolean);
  if (words.length <= 3) return words.join(NBSP);
  const out = [];
  for (let i = 0; i < words.length; i += 2) out.push(words.slice(i, i + 2).join(NBSP));
  return out.join(" ");
}

/**
 * Tiêu đề thẻ. Dạng "A & B": xuống dòng ngay sau dấu "&" để cụm sau không bị tách đôi
 * (vd. "Kế toán & / Báo cáo tài chính" thay vì "Kế toán & Báo / cáo tài chính").
 * keepWords: giữ từ ghép tiếng Việt không bị tách. Không đổi câu chữ (chỉ đổi chỗ xuống dòng).
 */
export default function AmpTitle({ text, keepWords = false }) {
  const raw = String(text ?? "");
  const fix = (part) => (keepWords ? keepPairs(part) : part);
  const parts = raw.split(" & ");
  if (parts.length < 2) return fix(raw);
  return parts.map((part, i) => (
    <Fragment key={i}>
      {fix(part)}
      {i < parts.length - 1 && (
        <>
          {" &"}
          <br />
        </>
      )}
    </Fragment>
  ));
}
