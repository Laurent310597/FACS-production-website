import { Fragment } from "react";

/**
 * Tiêu đề dạng "A & B": xuống dòng ngay sau dấu "&" để cụm sau không bị tách đôi
 * (vd. "Kế toán & / Báo cáo tài chính" thay vì "Kế toán & Báo / cáo tài chính"). Không đổi câu chữ.
 */
export default function AmpTitle({ text }) {
  const parts = String(text ?? "").split(" & ");
  if (parts.length < 2) return text;
  return parts.map((part, i) => (
    <Fragment key={i}>
      {part}
      {i < parts.length - 1 && (
        <>
          {" &"}
          <br />
        </>
      )}
    </Fragment>
  ));
}
