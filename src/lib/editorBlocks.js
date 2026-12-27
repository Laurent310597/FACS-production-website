// Thao tác trên nội dung trong trình soạn: chèn khối vào giữa bài và sửa bảng.
const BLOCK_TAGS = new Set(["P", "DIV", "H1", "H2", "H3", "H4", "H5", "H6", "UL", "OL", "BLOCKQUOTE", "FIGURE", "TABLE", "HR", "PRE"]);
const isBlock = (node) => node.nodeType === Node.ELEMENT_NODE && BLOCK_TAGS.has(node.tagName);

export function placeCaret(element) {
  const range = document.createRange();
  range.selectNodeContents(element);
  range.collapse(true);
  const selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
}

/** Phần tử (ô bảng, chú thích ảnh...) đang chứa con trỏ, nếu nằm trong trình soạn. */
export function closestAtCaret(editor, selector) {
  const node = window.getSelection()?.anchorNode;
  if (!node || !editor?.contains(node)) return null;
  const found = (node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement)?.closest(selector);
  return found && editor.contains(found) && found !== editor ? found : null;
}

/** Chèn khối ngay sau đoạn đang có con trỏ; không có con trỏ thì chèn cuối bài. Luôn có một đoạn trống phía sau để viết tiếp. */
export function insertBlock(editor, block, range) {
  let anchor = range && editor.contains(range.startContainer) ? range.startContainer : null;
  if (anchor === editor) anchor = editor.childNodes[Math.max(0, range.startOffset - 1)] || null;
  while (anchor && anchor.parentNode !== editor) anchor = anchor.parentNode;
  if (!anchor) anchor = editor.lastChild;
  // Dòng đầu bài có thể là chữ và chữ đậm nằm liền nhau, chưa bọc trong đoạn: đi tới hết dòng rồi mới chèn.
  while (anchor && !isBlock(anchor) && anchor.nextSibling && !isBlock(anchor.nextSibling)) anchor = anchor.nextSibling;

  if (!anchor) {
    editor.append(block);
  } else {
    anchor.after(block);
    const emptyParagraph = (anchor.tagName === "P" || anchor.tagName === "DIV") && !anchor.textContent.trim() && !anchor.querySelector("img, table, iframe, hr");
    if (emptyParagraph) anchor.remove();
  }
  if (!block.nextElementSibling || !["P", "DIV"].includes(block.nextElementSibling.tagName)) {
    const paragraph = document.createElement("p");
    paragraph.innerHTML = "<br>";
    block.after(paragraph);
  }
}

export function createFigure(src) {
  const figure = document.createElement("figure");
  const image = document.createElement("img");
  image.src = src;
  image.alt = "";
  figure.append(image);
  return figure;
}

/** Ghi mô tả ảnh (alt) và chú thích; ảnh cũ chưa có khung figure thì chỉ bọc khi cần chú thích. */
export function describeImage(image, { alt, caption }) {
  image.alt = alt;
  let figure = image.closest("figure");
  let element = figure?.querySelector("figcaption");
  if (!caption) {
    element?.remove();
    return;
  }
  if (!figure) {
    figure = document.createElement("figure");
    image.replaceWith(figure);
    figure.append(image);
  }
  if (!element) {
    element = document.createElement("figcaption");
    figure.append(element);
  }
  element.textContent = caption;
}

function createCell(tag) {
  const cell = document.createElement(tag);
  cell.innerHTML = "<br>";
  return cell;
}

/** Bảng mới, hàng đầu là hàng tiêu đề. */
export function createTable(rows, columns) {
  const table = document.createElement("table");
  const head = table.createTHead().insertRow();
  const body = table.createTBody();
  for (let column = 0; column < columns; column += 1) head.append(createCell("th"));
  for (let row = 1; row < rows; row += 1) {
    const line = body.insertRow();
    for (let column = 0; column < columns; column += 1) line.append(createCell("td"));
  }
  return table;
}

/** Sửa bảng theo ô đang đứng. Trả về ô nên đặt con trỏ, hoặc null khi cả bảng đã bị xoá. */
export function editTable(cell, action) {
  const table = cell.closest("table");
  const row = cell.parentElement;
  const index = cell.cellIndex;

  if (action === "addRow") {
    const line = document.createElement("tr");
    for (let column = 0; column < row.cells.length; column += 1) line.append(createCell("td"));
    if (row.parentElement.tagName === "THEAD") (table.tBodies[0] || table.createTBody()).prepend(line);
    else row.after(line);
    return line.cells[index];
  }
  if (action === "addColumn") {
    [...table.rows].forEach((line) => {
      const near = line.cells[Math.min(index, line.cells.length - 1)];
      if (near) near.after(createCell(near.tagName));
    });
    return cell.nextElementSibling;
  }

  let next = null;
  if (action === "removeRow") {
    next = (table.rows[row.rowIndex + 1] || table.rows[row.rowIndex - 1])?.cells[0] || null;
    row.remove();
  } else if (action === "removeColumn") {
    next = cell.nextElementSibling || cell.previousElementSibling;
    [...table.rows].forEach((line) => line.cells[index]?.remove());
  }
  if (!next) table.remove();
  return next;
}
