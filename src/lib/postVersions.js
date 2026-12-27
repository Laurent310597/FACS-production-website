// Lịch sử phiên bản và thùng rác: cơ sở dữ liệu tự giữ bản cũ mỗi khi bài đổi nội dung hoặc bị xoá (bảng post_versions).
import { supabase } from "./supabaseClient";

const SUMMARY = "id,post_id,kind,created_at,title_vi:snapshot->>title_vi,title_en:snapshot->>title_en";
const NOT_READY = new Set(["42P01", "PGRST205"]);

export const NOT_READY_MESSAGE = "Chức năng này chưa bật trên cơ sở dữ liệu. Phiên bản và bài đã xoá sẽ bắt đầu được giữ lại sau khi bật.";

function check(error) {
  if (error) throw new Error(NOT_READY.has(error.code) ? NOT_READY_MESSAGE : error.message);
}

/** Cơ sở dữ liệu đã giữ bản cũ chưa. Lỗi bất kỳ đều coi là chưa, để không hứa nhầm là xoá xong còn lấy lại được. */
export async function versionsReady() {
  const { error } = await supabase.from("post_versions").select("id").limit(1);
  return !error;
}

export async function listVersions(postId) {
  const { data, error } = await supabase.from("post_versions").select(SUMMARY).eq("post_id", postId).order("id", { ascending: false });
  check(error);
  return data;
}

export async function loadSnapshot(id) {
  const { data, error } = await supabase.from("post_versions").select("snapshot").eq("id", id).single();
  check(error);
  return data.snapshot;
}

/** Bài đang ở thùng rác: lần xoá gần nhất của mỗi bài hiện không còn trong danh sách bài viết. */
export async function listTrash() {
  const [deleted, posts] = await Promise.all([
    supabase.from("post_versions").select(SUMMARY).eq("kind", "delete").order("id", { ascending: false }),
    supabase.from("posts").select("id"),
  ]);
  check(deleted.error);
  check(posts.error);
  const seen = new Set(posts.data.map((post) => post.id));
  return deleted.data.filter((row) => !seen.has(row.post_id) && seen.add(row.post_id));
}

/** Đưa bài trở lại danh sách dưới dạng bản nháp, giữ nguyên mã bài để lịch sử phiên bản còn khớp. */
export async function restoreFromTrash(row) {
  const snapshot = await loadSnapshot(row.id);
  const { data } = await supabase.auth.getSession();
  const { error } = await supabase.from("posts").insert({ ...snapshot, status: "draft", published_at: null, created_by: data.session?.user?.id || null });
  if (error && /slug/i.test(error.message)) throw new Error("Đường dẫn của bài này đang được một bài khác sử dụng. Hãy đổi slug của bài kia rồi khôi phục lại.");
  check(error);
}

export async function purgeFromTrash(postId) {
  const { error } = await supabase.from("post_versions").delete().eq("post_id", postId);
  check(error);
}
