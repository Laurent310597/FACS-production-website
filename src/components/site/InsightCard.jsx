import { useState } from "react";
import { Link } from "react-router-dom";
import { formatPostDate, getCategoryLabel, getLocalizedPost } from "../../lib/insights";
import { coverImage } from "../../lib/coverImage";

// Thẻ bài viết gọn: ảnh bìa + chuyên mục, tiêu đề, người đăng, ngày đăng.
// Rê chuột / focus: phần nội dung trượt lên để lộ đoạn tóm tắt ngắn.
export default function InsightCard({ post, language, featuredLabel, onPointerEnter, onPointerLeave }) {
  const isVi = language === "vi";
  const localized = getLocalizedPost(post, language);
  const [broken, setBroken] = useState(false);
  const cover = coverImage(post.cover_image_url, 420);

  return (
    <article className="ins-card" onPointerEnter={onPointerEnter} onPointerLeave={onPointerLeave}>
      <Link to={`/insights/${localized.slug}`} className="ins-card__link">
        <div className="ins-card__media">
          {post.cover_image_url && !broken ? (
            <img
              src={cover.src}
              srcSet={cover.srcSet}
              sizes="(min-width: 1280px) 300px, (min-width: 768px) 45vw, 100vw"
              alt={localized.coverAlt}
              loading="lazy"
              decoding="async"
              onError={(event) => {
                // Dịch vụ tối ưu ảnh lỗi → thử ảnh gốc một lần, sau đó dùng nền thay thế.
                if (cover.srcSet && event.currentTarget.src !== post.cover_image_url) {
                  event.currentTarget.srcset = "";
                  event.currentTarget.src = post.cover_image_url;
                } else setBroken(true);
              }}
            />
          ) : (
            <span className="ins-card__placeholder" aria-hidden="true" />
          )}
          {post.featured && featuredLabel && <span className="ins-card__flag">{featuredLabel}</span>}
        </div>
        <div className="ins-card__body">
          <div className="ins-card__cat">{getCategoryLabel(post.category, language)}</div>
          <h3 className="ins-card__title">{localized.title}</h3>
          {localized.excerpt && (
            <div className="ins-card__more">
              <div>
                <p className="ins-card__excerpt">{localized.excerpt}</p>
              </div>
            </div>
          )}
          <div className="ins-card__meta">
            <span className="ins-card__author">{localized.author}</span>
            {post.published_at && (
              <>
                <span aria-hidden="true" className="ins-card__dot" />
                <time dateTime={post.published_at}>{formatPostDate(post.published_at, language)}</time>
              </>
            )}
          </div>
          <span className="sr-only">{isVi ? "Đọc bài viết" : "Read article"}</span>
        </div>
      </Link>
    </article>
  );
}
