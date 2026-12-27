/* global process */
// Thẻ chia sẻ cho bài Insights. Facebook, LinkedIn… không chạy JavaScript nên không thấy tiêu đề, mô tả, ảnh của từng bài.
// vercel.json chỉ chuyển các trình thu thập này tới đây; khách xem website và Google vẫn nhận trang bình thường.
import { clip, plainText, shareFields, SITE_URL } from "../src/lib/postSeo.js";

const FIELDS = "slug,slug_vi,slug_en,title_vi,title_en,excerpt_vi,excerpt_en,content_vi,content_en,seo_title_vi,seo_title_en,seo_description_vi,seo_description_en,cover_image_url,cover_image_alt_vi,cover_image_alt_en,published_at";

const escapeHtml = (value) => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#039;");

export function renderSharePage(post, slug) {
  const language = slug === post.slug_en && slug !== post.slug_vi ? "en" : "vi";
  const fields = shareFields(post, language);
  const title = escapeHtml(fields.title);
  const description = escapeHtml(clip(plainText(fields.description), 200));
  const url = escapeHtml(`${SITE_URL}/insights/${encodeURIComponent(fields.slug || slug)}`);
  const image = /^https:\/\//.test(fields.image) ? escapeHtml(fields.image) : "";
  const body = plainText(post[`content_${language}`] || post.content_vi || post.content_en);
  return `<!doctype html>
<html lang="${language}">
<head>
<meta charset="utf-8">
<title>${title} | FACS</title>
<meta name="description" content="${description}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="FACS">
<meta property="og:locale" content="${language === "vi" ? "vi_VN" : "en_US"}">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
${image ? `<meta property="og:image" content="${image}">\n<meta property="og:image:alt" content="${escapeHtml(fields.imageAlt)}">\n` : ""}<meta property="article:published_time" content="${escapeHtml(post.published_at || "")}">
<meta name="twitter:card" content="${image ? "summary_large_image" : "summary"}">
</head>
<body><article><h1>${title}</h1><p>${description}</p><p>${escapeHtml(body)}</p><p><a href="${url}">${url}</a></p></article></body>
</html>`;
}

async function loadPost(slug) {
  const base = process.env.VITE_SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  // Khoá công khai: quyền đọc của cơ sở dữ liệu chỉ cho thấy bài đã đăng.
  const query = new URLSearchParams({ select: FIELDS, or: `(slug.eq.${slug},slug_vi.eq.${slug},slug_en.eq.${slug})`, status: "eq.published", published_at: `lte.${new Date().toISOString()}`, limit: "1" });
  const response = await fetch(`${base}/rest/v1/posts?${query}`, { headers: { apikey: key } });
  if (!response.ok) throw new Error(`Supabase ${response.status}`);
  return (await response.json())[0] || null;
}

export async function GET(request) {
  const headers = { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "private, no-store" };
  const slug = new URL(request.url).searchParams.get("slug") || "";
  if (!/^[a-z0-9-]{1,120}$/.test(slug)) return new Response("Not found", { status: 404, headers });
  try {
    const post = await loadPost(slug);
    return post ? new Response(renderSharePage(post, slug), { headers }) : new Response("Not found", { status: 404, headers });
  } catch (error) {
    console.error("share page failed", error);
    return new Response("Temporarily unavailable", { status: 503, headers });
  }
}
