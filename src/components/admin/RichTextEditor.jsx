import { useEffect, useRef, useState } from "react";
import {
  Bold,
  Heading2,
  ImagePlus,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Loader2,
  Quote,
  Redo2,
  RemoveFormatting,
  Table,
  Trash2,
  Underline,
  Undo2,
} from "lucide-react";
import { closestAtCaret, createFigure, createTable, describeImage, editTable, insertBlock, placeCaret } from "../../lib/editorBlocks";
import { btnGhost, btnSecondary, input, label as labelClass } from "./ui/styles";

const tools = [
  [Bold, "In đậm", "bold"],
  [Italic, "In nghiêng", "italic"],
  [Underline, "Gạch chân", "underline"],
  [Heading2, "Tiêu đề phụ", "formatBlock", "H2"],
  [Quote, "Trích dẫn", "formatBlock", "BLOCKQUOTE"],
  [List, "Danh sách", "insertUnorderedList"],
  [ListOrdered, "Danh sách số", "insertOrderedList"],
  [Undo2, "Hoàn tác", "undo"],
  [Redo2, "Làm lại", "redo"],
  [RemoveFormatting, "Xóa định dạng", "removeFormat"],
];

const tableActions = [
  ["addRow", "Thêm hàng"],
  ["addColumn", "Thêm cột"],
  ["removeRow", "Xoá hàng"],
  ["removeColumn", "Xoá cột"],
  ["removeTable", "Xoá bảng"],
];

const toolButton = "flex h-9 w-9 items-center justify-center rounded-lg text-ink-2 transition hover:bg-cyan-300/12 hover:text-cyan-100 disabled:opacity-50";
const clamp = (number, min, max) => Math.min(max, Math.max(min, Math.round(Number(number)) || min));

/** Trình soạn nội dung. Có `onUploadImage(file) => url` thì hiện thêm công cụ chèn ảnh và bảng. */
export default function RichTextEditor({ value, onChange, placeholder, onUploadImage }) {
  const editorRef = useRef(null);
  const fileRef = useRef(null);
  const caretRef = useRef(null); // chỗ đứng trong bài trước khi mở hộp chọn ảnh / bảng
  const imageRef = useRef(null); // ảnh đang sửa mô tả
  const [panel, setPanel] = useState(null); // "table" | "image" | null
  const [size, setSize] = useState({ rows: 3, columns: 3 });
  const [details, setDetails] = useState({ alt: "", caption: "" });
  const [inTable, setInTable] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== (value || "")) {
      editorRef.current.innerHTML = value || "";
    }
  }, [value]);

  useEffect(() => {
    const onSelection = () => setInTable(Boolean(closestAtCaret(editorRef.current, "th, td")));
    document.addEventListener("selectionchange", onSelection);
    return () => document.removeEventListener("selectionchange", onSelection);
  }, []);

  const emit = () => onChange(editorRef.current?.innerHTML || "");

  const rememberCaret = () => {
    const selection = window.getSelection();
    const range = selection?.rangeCount ? selection.getRangeAt(0) : null;
    caretRef.current = range && editorRef.current?.contains(range.startContainer) ? range.cloneRange() : null;
  };

  const openImage = (image) => {
    imageRef.current = image;
    setDetails({ alt: image.alt || "", caption: image.closest("figure")?.querySelector("figcaption")?.textContent || "" });
    setPanel("image");
  };

  const uploadImage = async (file) => {
    if (!file || uploading) return;
    setError("");
    setUploading(true);
    try {
      const url = await onUploadImage(file);
      // Đã chuyển sang ngôn ngữ khác hoặc rời trang trong lúc tải: không chèn nhầm chỗ.
      if (!editorRef.current) return;
      const figure = createFigure(url);
      insertBlock(editorRef.current, figure, caretRef.current);
      emit();
      openImage(figure.querySelector("img"));
    } catch (uploadError) {
      setError(uploadError.message);
    } finally {
      setUploading(false);
    }
  };

  const updateImage = (field, text) => {
    const next = { ...details, [field]: text };
    setDetails(next);
    if (!editorRef.current?.contains(imageRef.current)) return;
    describeImage(imageRef.current, { alt: next.alt.trim(), caption: next.caption.trim() });
    emit();
  };

  const removeImage = () => {
    if (editorRef.current?.contains(imageRef.current)) {
      (imageRef.current.closest("figure") || imageRef.current).remove();
      emit();
    }
    setPanel(null);
  };

  const addTable = () => {
    const table = createTable(clamp(size.rows, 2, 30), clamp(size.columns, 1, 10));
    insertBlock(editorRef.current, table, caretRef.current);
    emit();
    setPanel(null);
    editorRef.current.focus();
    placeCaret(table.querySelector("th"));
  };

  const changeTable = (action) => {
    const cell = closestAtCaret(editorRef.current, "th, td");
    if (!cell) return;
    const next = editTable(cell, action);
    if (next) placeCaret(next);
    emit();
  };

  const onKeyDown = (event) => {
    if (event.key === "Tab") {
      const cell = closestAtCaret(editorRef.current, "th, td");
      if (!cell) return;
      const cells = [...cell.closest("table").querySelectorAll("th, td")];
      const target = cells[cells.indexOf(cell) + (event.shiftKey ? -1 : 1)];
      if (!target) return; // ở ô đầu / ô cuối, Tab rời trình soạn như bình thường
      event.preventDefault();
      placeCaret(target);
    }
    if (event.key === "Enter" && !event.shiftKey) {
      const figure = closestAtCaret(editorRef.current, "figcaption")?.closest("figure");
      if (!figure) return;
      event.preventDefault();
      if (!figure.nextElementSibling) {
        figure.insertAdjacentHTML("afterend", "<p><br></p>");
        emit();
      }
      placeCaret(figure.nextElementSibling);
    }
  };

  // Chỉ nhận ảnh dán trực tiếp (ảnh chụp màn hình); dán từ Word có cả chữ thì để trình duyệt dán chữ như cũ.
  const onPaste = (event) => {
    if (!onUploadImage) return;
    const file = [...event.clipboardData.files].find((item) => item.type.startsWith("image/"));
    if (!file || event.clipboardData.getData("text/plain").trim()) return;
    event.preventDefault();
    rememberCaret();
    uploadImage(file);
  };

  const onDrop = (event) => {
    if (!onUploadImage || !event.dataTransfer.files.length) return;
    event.preventDefault();
    rememberCaret();
    uploadImage([...event.dataTransfer.files].find((item) => item.type.startsWith("image/")));
  };

  const runCommand = (command, commandValue) => {
    editorRef.current?.focus();
    document.execCommand(command, false, commandValue);
    onChange(editorRef.current?.innerHTML || "");
  };

  const addLink = () => {
    const url = window.prompt("Dán đường dẫn cần chèn:", "https://");
    if (!url) return;
    runCommand("createLink", url);
  };

  return (
    <div className="overflow-clip rounded-2xl border border-white/10 bg-cms-2 focus-within:border-cyan-300/35">
      {/* Thanh công cụ đi theo khi cuộn, để sửa được ảnh và bảng ở cuối bài dài. */}
      <div className="z-10 md:sticky md:top-[68px]">
      <div className="flex flex-wrap gap-1 border-b border-white/10 bg-cms-1 p-2">
        {tools.map(([Icon, label, command, commandValue]) => (
          <button
            key={label}
            type="button"
            title={label}
            aria-label={label}
            onMouseDown={(event) => {
              event.preventDefault();
              runCommand(command, commandValue);
            }}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-2 transition hover:bg-cyan-300/12 hover:text-cyan-100"
          >
            <Icon size={17} />
          </button>
        ))}
        <button
          type="button"
          title="Chèn liên kết"
          aria-label="Chèn liên kết"
          onMouseDown={(event) => {
            event.preventDefault();
            addLink();
          }}
          className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-2 transition hover:bg-cyan-300/12 hover:text-cyan-100"
        >
          <LinkIcon size={17} />
        </button>
        {onUploadImage && (
          <>
            <button type="button" title="Chèn ảnh" aria-label="Chèn ảnh" disabled={uploading} onMouseDown={(event) => event.preventDefault()} onClick={() => { rememberCaret(); fileRef.current.click(); }} className={toolButton}>
              {uploading ? <Loader2 size={17} className="animate-spin" /> : <ImagePlus size={17} />}
            </button>
            <button type="button" title="Chèn bảng" aria-label="Chèn bảng" aria-expanded={panel === "table"} onMouseDown={(event) => event.preventDefault()} onClick={() => { rememberCaret(); setPanel(panel === "table" ? null : "table"); }} className={toolButton}>
              <Table size={17} />
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="hidden"
              onChange={(event) => {
                uploadImage(event.target.files?.[0]);
                event.target.value = "";
              }}
            />
          </>
        )}
      </div>
      {error && <p role="alert" className="border-b border-white/10 px-5 py-3 text-sm text-red-200">{error}</p>}
      {panel === "table" && (
        <div className="flex flex-wrap items-end gap-3 border-b border-white/10 bg-cms-1 px-4 py-3">
          <label className="w-24"><span className={labelClass}>Số hàng</span><input type="number" min="2" max="30" value={size.rows} onChange={(event) => setSize({ ...size, rows: event.target.value })} className={input} /></label>
          <label className="w-24"><span className={labelClass}>Số cột</span><input type="number" min="1" max="10" value={size.columns} onChange={(event) => setSize({ ...size, columns: event.target.value })} className={input} /></label>
          <button type="button" onClick={addTable} className={btnSecondary}>Chèn bảng</button>
          <p className="basis-full text-xs text-ink-3">Hàng đầu tiên là hàng tiêu đề.</p>
        </div>
      )}
      {panel === "image" && (
        <div className="grid gap-3 border-b border-white/10 bg-cms-1 px-4 py-3 md:grid-cols-2">
          <label><span className={labelClass}>Chú thích dưới ảnh</span><input value={details.caption} onChange={(event) => updateImage("caption", event.target.value)} placeholder="Không bắt buộc" className={input} /></label>
          <label><span className={labelClass}>Mô tả ảnh cho Google và người khiếm thị</span><input value={details.alt} onChange={(event) => updateImage("alt", event.target.value)} placeholder="Ảnh này cho thấy điều gì?" className={input} /></label>
          <div className="flex gap-2 md:col-span-2">
            <button type="button" onClick={() => setPanel(null)} className={btnSecondary}>Xong</button>
            <button type="button" onClick={removeImage} className={btnGhost}><Trash2 size={16} /> Xoá ảnh</button>
          </div>
        </div>
      )}
      {onUploadImage && inTable && (
        <div role="toolbar" aria-label="Sửa bảng" className="flex flex-wrap gap-1 border-b border-white/10 bg-cms-1 px-2 py-1.5">
          {tableActions.map(([action, name]) => (
            <button key={action} type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => changeTable(action)} className="rounded-lg px-3 py-1.5 text-sm text-ink-2 transition hover:bg-cyan-300/12 hover:text-cyan-100">{name}</button>
          ))}
        </div>
      )}
      </div>
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        data-placeholder={placeholder}
        onInput={(event) => onChange(event.currentTarget.innerHTML)}
        onKeyDown={onKeyDown}
        onPaste={onPaste}
        onDragOver={(event) => onUploadImage && event.preventDefault()}
        onDrop={onDrop}
        onClick={(event) => {
          if (onUploadImage && event.target.tagName === "IMG") openImage(event.target);
        }}
        className="admin-rich-editor min-h-[360px] px-5 py-5 text-[16px] leading-8 text-ink-1 outline-none"
      />
    </div>
  );
}
