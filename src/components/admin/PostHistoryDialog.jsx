import { useEffect, useMemo, useState } from "react";
import { History, Loader2, RotateCcw, X } from "lucide-react";
import { cleanArticleHtml } from "../../lib/articleHtml";
import { listVersions, loadSnapshot } from "../../lib/postVersions";
import { formatVietnamDateTime } from "../../lib/publication";
import { btnPrimary } from "./ui/styles";

/** Các bản cũ của bài: chọn để xem, rồi đưa vào trình soạn. Website chỉ đổi khi người viết bấm lưu. */
export default function PostHistoryDialog({ postId, language, onRestore, onClose }) {
  const [versions, setVersions] = useState(null);
  const [selected, setSelected] = useState(null);
  const [snapshot, setSnapshot] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    listVersions(postId).then((rows) => active && setVersions(rows), (loadError) => active && setError(loadError.message));
    return () => { active = false; };
  }, [postId]);

  useEffect(() => {
    const onKey = (event) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    if (!selected) return undefined;
    let active = true;
    loadSnapshot(selected).then((data) => active && setSnapshot(data), (loadError) => active && setError(loadError.message));
    return () => { active = false; };
  }, [selected]);

  const choose = (id) => {
    if (id === selected) return;
    setSnapshot(null);
    setSelected(id);
  };

  const pick = (name) => snapshot?.[`${name}_${language}`] || snapshot?.[`${name}_${language === "vi" ? "en" : "vi"}`] || "";
  const html = useMemo(() => cleanArticleHtml(snapshot?.[`content_${language}`] || ""), [snapshot, language]);

  return (
    <div role="presentation" onClick={onClose} className="fixed inset-0 z-[120] flex items-center justify-center bg-[#020811]/85 p-4 backdrop-blur-md">
      <section role="dialog" aria-modal="true" aria-labelledby="post-history-title" onClick={(event) => event.stopPropagation()} className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-[20px] border border-white/10 bg-cms-1">
        <div className="flex items-center justify-between gap-4 border-b border-white/10 px-5 py-4 md:px-7">
          <div>
            <h2 id="post-history-title" className="flex items-center gap-2 text-lg font-semibold"><History size={19} className="text-cyan-300" /> Lịch sử phiên bản</h2>
            <p className="mt-1 text-xs text-ink-3">CMS giữ 30 bản gần nhất. Bản cũ chỉ được đưa vào trình soạn, website chưa đổi cho tới khi anh/chị lưu.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Đóng" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 text-ink-2 transition hover:text-ink-1"><X size={18} /></button>
        </div>
        {error && <div role="alert" className="m-5 rounded-2xl border border-amber-300/20 bg-amber-300/[0.07] px-5 py-4 text-sm text-ink-1">{error}</div>}
        {!error && !versions && <div className="flex min-h-60 items-center justify-center"><Loader2 className="animate-spin text-cyan-300" /></div>}
        {versions?.length === 0 && <p className="px-6 py-16 text-center text-sm text-ink-3">Chưa có bản cũ nào. Bản đầu tiên xuất hiện sau lần lưu có thay đổi nội dung.</p>}
        {versions?.length > 0 && (
          <div className="grid min-h-0 flex-1 md:grid-cols-[280px_minmax(0,1fr)]">
            <ul className="max-h-48 overflow-y-auto border-b border-white/10 p-3 md:max-h-none md:border-b-0 md:border-r">
              {versions.map((version) => (
                <li key={version.id}>
                  <button type="button" aria-pressed={selected === version.id} onClick={() => choose(version.id)} className={`w-full rounded-xl px-3 py-2.5 text-left transition ${selected === version.id ? "bg-cyan-300/[0.12]" : "hover:bg-white/[0.04]"}`}>
                    <span className="block text-sm font-semibold text-ink-1">{version.kind === "delete" ? "Trước khi xoá" : "Trước lần lưu"} {formatVietnamDateTime(version.created_at)}</span>
                    <span className="mt-0.5 block truncate text-xs text-ink-3">{version[`title_${language}`] || version.title_vi || version.title_en}</span>
                  </button>
                </li>
              ))}
            </ul>
            <div className="flex min-h-0 flex-col">
              {!selected ? (
                <p className="px-6 py-16 text-center text-sm text-ink-3">Chọn một bản để xem nội dung.</p>
              ) : !snapshot ? (
                <div className="flex min-h-60 items-center justify-center">{!error && <Loader2 className="animate-spin text-cyan-300" />}</div>
              ) : (
                <>
                  <div className="min-h-0 flex-1 overflow-y-auto p-6 md:p-8">
                    <h3 className="text-2xl font-bold leading-tight">{pick("title")}</h3>
                    {pick("excerpt") && <p className="mt-3 text-ink-2">{pick("excerpt")}</p>}
                    <div className="mt-6 border-t border-white/10 pt-6">
                      {html ? <div className="facs-article" dangerouslySetInnerHTML={{ __html: html }} /> : <p className="text-sm text-ink-3">Bản này chưa có nội dung ở ngôn ngữ đang chọn.</p>}
                    </div>
                  </div>
                  <div className="flex justify-end border-t border-white/10 p-4"><button type="button" className={btnPrimary} onClick={() => onRestore(snapshot)}><RotateCcw size={16} /> Đưa bản này vào trình soạn</button></div>
                </>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
