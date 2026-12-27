import assert from "node:assert/strict";
import test from "node:test";
import { renderSharePage, GET } from "../api/share.js";
import { countArticleViews } from "../src/lib/overviewMetrics.js";
import { seoChecks } from "../src/lib/postSeo.js";

const post = {
  slug: "bai-a", slug_vi: "bai-a", slug_en: "post-a", title_vi: 'Thuế "mới" <2027>', title_en: "New tax", excerpt_vi: "Mô tả ngắn", excerpt_en: "Short",
  content_vi: "<h2>Mục</h2><p>Nội dung</p>", content_en: "<p>Body</p>", cover_image_url: "https://img.test/a.webp", published_at: "2026-12-01T00:00:00Z",
};

test("trang chia sẻ đúng ngôn ngữ và không để lọt HTML từ tiêu đề", () => {
  const vi = renderSharePage(post, "bai-a");
  assert.match(vi, /og:title" content="Thuế &quot;mới&quot; &lt;2027&gt;"/);
  assert.match(vi, /og:image" content="https:\/\/img\.test\/a\.webp"/);
  const en = renderSharePage(post, "post-a");
  assert.match(en, /<html lang="en">/);
  assert.match(en, /og:url" content="https:\/\/facs\.vn\/insights\/post-a"/);
});

test("slug lạ bị từ chối trước khi hỏi cơ sở dữ liệu", async () => {
  assert.equal((await GET(new Request("https://x.test/api/share?slug=a,b)or(1"))).status, 404);
});

test("danh sách SEO báo đúng mục còn thiếu", () => {
  const missing = (value) => seoChecks(value, "vi").filter((item) => !item.ok).map((item) => item.id);
  assert.deepEqual(missing(post), ["description", "length", "alt"]);
  assert.deepEqual(missing({ ...post, content_vi: `${post.content_vi}<img src="a" alt="">` }), ["description", "length", "alt", "images"]);
  assert.deepEqual(missing({ ...post, seo_description_vi: "x".repeat(100), cover_image_alt_vi: "Ảnh", content_vi: `${post.content_vi}<img src="a" alt="Biểu đồ">` }), []);
});

test("đếm lượt đọc theo bài", () => {
  const event = (path, session_id) => ({ path, session_id });
  const rows = countArticleViews([{ id: "1", ...post }], [event("/insights/bai-a", "s1"), event("/insights/post-a", "s1"), event("/insights/post-a/", "s2"), event("/insights/la", "s3")]);
  assert.deepEqual(rows, [{ id: "1", title: post.title_vi, views: 3, sessions: 2 }, { id: null, title: "/insights/la", views: 1, sessions: 1 }]);
});
