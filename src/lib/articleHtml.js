import DOMPurify from "dompurify";

const BLOCKS = "ul, ol, p, div, table, blockquote, figure, pre";
const MEDIA = "img, iframe, video, svg, table, hr";

/**
 * Làm sạch nội dung bài viết / mô tả công việc trước khi hiển thị trên website.
 * Ngoài lọc an toàn (DOMPurify), còn gỡ những lỗi định dạng hay gặp khi dán từ nơi khác:
 * - Màu chữ / màu nền gán cứng (vd. chữ trắng) → bỏ, để chữ theo màu của giao diện sáng hoặc tối.
 * - Tiêu đề bọc cả danh sách / đoạn văn (vd. <h3><ul>…</ul></h3>) → gỡ lớp tiêu đề.
 * - Tiêu đề rỗng (chỉ có <br>) → bỏ, tránh khoảng trống lớn.
 */
export function cleanArticleHtml(html = "") {
  const clean = DOMPurify.sanitize(html || "");
  if (!clean || typeof document === "undefined") return clean;

  const template = document.createElement("template");
  template.innerHTML = clean;
  const root = template.content;

  root.querySelectorAll("[style]").forEach((el) => {
    el.style.removeProperty("color");
    el.style.removeProperty("background-color");
    el.style.removeProperty("background");
    if (!el.getAttribute("style")?.trim()) el.removeAttribute("style");
  });

  root.querySelectorAll("h1, h2, h3, h4, h5, h6").forEach((heading) => {
    if (heading.querySelector(BLOCKS)) {
      heading.replaceWith(...heading.childNodes);
    } else if (!heading.textContent.trim() && !heading.querySelector(MEDIA)) {
      heading.remove();
    }
  });

  // Bảng nhiều cột cuộn ngang trong khung riêng, không làm vỡ trang trên điện thoại.
  root.querySelectorAll("table").forEach((table) => {
    if (table.parentElement?.closest("table, .facs-table")) return;
    const frame = document.createElement("div");
    frame.className = "facs-table";
    table.replaceWith(frame);
    frame.append(table);
  });

  return template.innerHTML;
}
