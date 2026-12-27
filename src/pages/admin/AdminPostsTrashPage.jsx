import { useEffect, useState } from "react";
import { ArrowLeft, RotateCcw, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { SkeletonRows } from "../../components/admin/ui/Skeleton";
import { useConfirm } from "../../components/admin/ui/confirmContext";
import { btnGhost, btnSecondary, card } from "../../components/admin/ui/styles";
import { useToast } from "../../components/admin/ui/toastContext";
import { listTrash, purgeFromTrash, restoreFromTrash } from "../../lib/postVersions";
import { formatVietnamDateTime } from "../../lib/publication";

const titleOf = (row) => row.title_vi || row.title_en || "Bài viết chưa có tiêu đề";

export default function AdminPostsTrashPage() {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");
  const [working, setWorking] = useState("");
  const askConfirm = useConfirm();
  const toast = useToast();

  useEffect(() => {
    let active = true;
    listTrash().then((data) => active && setRows(data), (loadError) => active && setError(loadError.message));
    return () => { active = false; };
  }, []);

  const run = async (row, action, message) => {
    setWorking(row.post_id);
    try {
      await action();
      setRows((current) => current.filter((item) => item.post_id !== row.post_id));
      toast.success(message);
    } catch (actionError) {
      toast.error(actionError.message);
    } finally {
      setWorking("");
    }
  };

  const restore = (row) => run(row, () => restoreFromTrash(row), "Đã khôi phục bài thành bản nháp.");
  const purge = async (row) => {
    const ok = await askConfirm({ title: `Xoá vĩnh viễn “${titleOf(row)}”?`, message: "Bài và toàn bộ phiên bản cũ sẽ mất hẳn, không lấy lại được.", confirmText: "Xoá vĩnh viễn", danger: true });
    if (ok) await run(row, () => purgeFromTrash(row.post_id), "Đã xoá vĩnh viễn.");
  };

  return (
    <>
      <Link to="/admin/posts" className="inline-flex items-center gap-2 text-sm text-ink-2 transition hover:text-cyan-200"><ArrowLeft size={16} /> Danh sách bài viết</Link>
      <h1 className="mt-3 text-3xl font-bold md:text-4xl">Thùng rác</h1>
      <p className="mt-2 max-w-2xl text-sm text-ink-2">Bài đã xoá được giữ ở đây cho tới khi anh/chị xoá vĩnh viễn. Khôi phục sẽ đưa bài về bản nháp, chưa hiện trên website.</p>
      <div className="mt-7">
        {error ? (
          <div role="alert" className="rounded-2xl border border-amber-300/20 bg-amber-300/[0.07] px-5 py-4 text-sm text-ink-1">{error}</div>
        ) : !rows ? <SkeletonRows rows={3} /> : rows.length === 0 ? (
          <div className={`${card} py-16 text-center text-ink-3`}><Trash2 className="mx-auto mb-4" /> Thùng rác đang trống.</div>
        ) : (
          <ul className="space-y-3">
            {rows.map((row) => (
              <li key={row.post_id} className={`${card} flex flex-col gap-4 md:flex-row md:items-center md:justify-between`}>
                <div className="min-w-0">
                  <h2 className="font-semibold text-ink-1">{titleOf(row)}</h2>
                  <p className="mt-1 text-sm text-ink-3">Đã xoá {formatVietnamDateTime(row.created_at)}</p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button type="button" className={btnSecondary} disabled={Boolean(working)} onClick={() => restore(row)}><RotateCcw size={16} /> Khôi phục</button>
                  <button type="button" className={btnGhost} disabled={Boolean(working)} onClick={() => purge(row)}><Trash2 size={16} /> Xoá vĩnh viễn</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
