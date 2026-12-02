import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import InsightCard from "./InsightCard";
import { fallbackPosts, getCategoryLabel, getLocalizedPost, POST_CARD_COLUMNS } from "../../lib/insights";
import { supabase } from "../../lib/supabaseClient";
import { photos } from "../../data/photos";

const bannerUrl = (w) => `https://images.unsplash.com/${photos.homeInsightBanner.id}?auto=format&fit=crop&w=${w}&q=72`;
const byDate = (a, b) => (Date.parse(b.published_at || b.created_at || 0) || 0) - (Date.parse(a.published_at || a.created_at || 0) || 0);

/**
 * Trang chủ – phần Góc nhìn:
 * 1. Banner ảnh toàn khung với tiêu đề bài viết được chọn "Hiển thị trên banner Trang chủ" trong CMS
 *    (nhiều bài được chọn → bài mới nhất; chưa chọn bài nào → bài nổi bật / bài mới nhất) và nút "Đọc thêm".
 * 2. Hàng thẻ bài viết nổi bật (Featured); nếu chưa đủ 4 bài, bổ sung bằng bài mới nhất.
 */
export default function HomeInsights({ isVi }) {
  const language = isVi ? "vi" : "en";
  const [posts, setPosts] = useState(null);

  useEffect(() => {
    let alive = true;
    if (!supabase) {
      Promise.resolve().then(() => alive && setPosts(fallbackPosts));
      return () => {
        alive = false;
      };
    }
    supabase
      .from("posts")
      .select(POST_CARD_COLUMNS)
      .eq("status", "published")
      .lte("published_at", new Date().toISOString())
      .order("published_at", { ascending: false })
      .limit(24)
      .then(({ data, error }) => {
        if (!alive) return;
        if (error) console.error("Unable to load homepage insights:", error);
        setPosts(error ? fallbackPosts : data || []);
      });
    return () => {
      alive = false;
    };
  }, []);

  const { hero, featured } = useMemo(() => {
    const list = [...(posts || [])].sort(byDate);
    const heroPost = list.find((p) => p.homepage_hero) || list.find((p) => p.featured) || list[0] || null;
    const rest = list.filter((p) => p !== heroPost);
    const picks = [...rest.filter((p) => p.featured), ...rest.filter((p) => !p.featured)].slice(0, 4);
    return { hero: heroPost, featured: picks };
  }, [posts]);

  const heroLocalized = hero ? getLocalizedPost(hero, language) : null;

  return (
    <>
      <section className="home-feature" aria-label={isVi ? "Bài viết tiêu điểm" : "Featured insight"}>
        <img
          className="home-feature__img"
          src={bannerUrl(1600)}
          srcSet={[960, 1600, 2400].map((w) => `${bannerUrl(w)} ${w}w`).join(", ")}
          sizes="100vw"
          alt={isVi ? photos.homeInsightBanner.altVi : photos.homeInsightBanner.alt}
          loading="lazy"
          decoding="async"
        />
        <span className="home-feature__shade" aria-hidden="true" />

        <div className="container relative z-10 mx-auto px-6 lg:px-12">
          <motion.div
            className="home-feature__content"
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          >
            {hero ? (
              <>
                <span className="home-feature__chip">{getCategoryLabel(hero.category, language)}</span>
                <h2 className="home-feature__title">{heroLocalized.title}</h2>
                {heroLocalized.excerpt && <p className="home-feature__excerpt">{heroLocalized.excerpt}</p>}
                <Link to={`/insights/${heroLocalized.slug}`} className="home-feature__btn">
                  {isVi ? "Đọc thêm" : "Read more"}
                  <ArrowRight size={17} />
                </Link>
              </>
            ) : posts === null ? (
              <div className="home-feature__loading" aria-hidden="true">
                <span className="site-skeleton" />
                <span className="site-skeleton" />
              </div>
            ) : (
              // Chưa có bài viết nào: banner giới thiệu chung, dẫn tới trang Góc nhìn.
              <>
                <span className="home-feature__chip">{isVi ? "Góc nhìn" : "Insights"}</span>
                <h2 className="home-feature__title">{isVi ? "Tri thức kinh doanh chiến lược" : "Strategic Business Intelligence"}</h2>
                <p className="home-feature__excerpt">
                  {isVi
                    ? "Phân tích thực tiễn về kế toán, thuế, tài chính, pháp lý và quản trị dành cho doanh nghiệp tại Việt Nam."
                    : "Practical perspectives on accounting, tax, finance, legal compliance and governance for enterprises in Vietnam."}
                </p>
                <Link to="/insights" className="home-feature__btn">
                  {isVi ? "Xem các bài viết" : "Browse insights"}
                  <ArrowRight size={17} />
                </Link>
              </>
            )}
          </motion.div>
        </div>
      </section>

      {(posts === null || featured.length > 0) && (
      <section className="border-b border-white/10 py-24 lg:py-28">
        <div className="container mx-auto px-6 lg:px-12">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <h2 className="text-4xl font-bold leading-tight lg:text-5xl">{isVi ? "Góc nhìn nổi bật" : "Featured Insights"}</h2>
            <Link to="/insights" className="site-more">
              {isVi ? "Xem tất cả bài viết" : "View all insights"}
              <ArrowRight size={16} />
            </Link>
          </div>
          <div className="ins-grid mt-12">
            {posts === null
              ? [0, 1, 2, 3].map((i) => (
                  <div key={i} className="ins-card ins-card--skeleton" aria-hidden="true">
                    <div className="ins-card__media site-skeleton" />
                    <div className="ins-card__body" />
                  </div>
                ))
              : featured.map((post, i) => (
                  <motion.div
                    key={post.id}
                    initial={{ opacity: 0, y: 18 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.5, delay: i * 0.06 }}
                  >
                    <InsightCard post={post} language={language} featuredLabel={isVi ? "Nổi bật" : "Featured"} />
                  </motion.div>
                ))}
          </div>
        </div>
      </section>
      )}
    </>
  );
}
