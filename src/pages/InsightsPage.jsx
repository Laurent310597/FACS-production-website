import { useEffect, useMemo, useRef, useState } from "react";
import { Search } from "lucide-react";
import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import Footer from "../components/Footer";
import SiteBackdrop from "../components/site/SiteBackdrop";
import InsightsBackdrop from "../components/site/InsightsBackdrop";
import InsightCard from "../components/site/InsightCard";
import { coverImage } from "../lib/coverImage";
import Navbar from "../components/Navbar";
import SitePhoto from "../components/site/SitePhoto";
import { photos } from "../data/photos";
import { useLanguage } from "../components/LanguageContext";
import {
  fallbackPosts,
  getLocalizedPost,
  POST_CARD_COLUMNS,
  insightCategories,
} from "../lib/insights";
import { isSupabaseConfigured, supabase } from "../lib/supabaseClient";

function PostSkeleton() {
  return (
    <div className="ins-card ins-card--skeleton" aria-hidden="true">
      <div className="ins-card__media site-skeleton" />
      <div className="ins-card__body">
        <div className="h-3 w-20 site-skeleton rounded-full bg-white/[0.08]" />
        <div className="mt-3 h-5 w-11/12 site-skeleton rounded-full bg-white/[0.08]" />
        <div className="mt-2 h-5 w-2/3 site-skeleton rounded-full bg-white/[0.08]" />
      </div>
    </div>
  );
}

export default function InsightsPage() {
  const { language } = useLanguage();
  const isVi = language === "vi";
  const [posts, setPosts] = useState(isSupabaseConfigured ? [] : fallbackPosts);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const listRef = useRef(null);
  const [glow, setGlow] = useState(null);
  const showGlow = (event, image) => {
    const host = listRef.current?.getBoundingClientRect();
    const card = event.currentTarget.getBoundingClientRect();
    if (!host) return;
    setGlow({ x: card.left - host.left + card.width / 2, y: card.top - host.top + card.height / 2, image });
  };

  useEffect(() => {
    let active = true;

    const fetchPosts = async (showLoading = false) => {
      if (!supabase) {
        setPosts(fallbackPosts);
        setLoading(false);
        return;
      }

      if (showLoading) setLoading(true);
      const { data, error } = await supabase
        .from("posts")
        .select(POST_CARD_COLUMNS)
        .eq("status", "published")
        .lte("published_at", new Date().toISOString())
        .order("featured", { ascending: false })
        .order("published_at", { ascending: false });

      if (!active) return;
      if (error) {
        console.error("Unable to load Insights posts:", error);
        if (showLoading) setPosts(fallbackPosts);
      } else {
        setPosts(data || []);
      }
      setLoading(false);
    };

    const refreshOnFocus = () => fetchPosts(false);
    fetchPosts(true);
    const refreshTimer = window.setInterval(() => fetchPosts(false), 60000);
    window.addEventListener("focus", refreshOnFocus);

    return () => {
      active = false;
      window.clearInterval(refreshTimer);
      window.removeEventListener("focus", refreshOnFocus);
    };
  }, []);

  const visiblePosts = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return posts.filter((post) => {
      const localized = getLocalizedPost(post, language);
      const matchesCategory = category === "all" || post.category === category;
      const matchesQuery = !normalized || `${localized.title} ${localized.excerpt}`.toLowerCase().includes(normalized);
      return matchesCategory && matchesQuery;
    })
      // Bài nổi bật (Featured) ghim lên đầu; trong mỗi nhóm, bài mới nhất trước rồi giảm dần theo ngày đăng.
      .sort(
        (a, b) =>
          Number(Boolean(b.featured)) - Number(Boolean(a.featured)) ||
          (Date.parse(b.published_at || b.created_at || 0) || 0) - (Date.parse(a.published_at || a.created_at || 0) || 0),
      );
  }, [posts, query, category, language]);

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top_right,rgba(0,183,255,0.10),transparent_30%),linear-gradient(135deg,#0d1726_0%,#101b2f_48%,#132238_100%)] text-white">
      <Navbar />
      <section className="relative overflow-hidden border-b border-white/10 pb-28 pt-24 md:pb-36 md:pt-32">
        <SiteBackdrop />
        <div className="container relative z-10 mx-auto px-6 lg:px-12">
          <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] xl:gap-16">
          <div>
            <h1 className="text-5xl font-bold leading-[1.05] tracking-[-3px] lg:text-7xl">
              {isVi ? <><span className="sm:block">Tri thức kinh doanh</span> chiến lược</> : "Strategic Business Intelligence"}
            </h1>
            <p className="mt-7 max-w-2xl text-lg leading-relaxed text-slate-400">
              {isVi
                ? "Phân tích thực tiễn về kế toán, thuế, tài chính, pháp lý và quản trị dành cho doanh nghiệp tại Việt Nam."
                : "Practical perspectives on accounting, tax, finance, legal compliance and governance for enterprises in Vietnam."}
            </p>
          </div>
            <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.8, delay: 0.15 }}>
                <SitePhoto photo={photos.insightsHero} alt={isVi ? photos.insightsHero.altVi : photos.insightsHero.alt} priority className="site-photo--hero aspect-[16/10] lg:aspect-[4/3]" sizes="(min-width: 1280px) 540px, (min-width: 1024px) 44vw, 100vw" />
              </motion.div>
          </div>
        </div>
      </section>

      <section ref={listRef} className="relative overflow-hidden border-b border-white/10 pb-24 pt-14 md:pb-32">
        <InsightsBackdrop glow={glow} />
        <div className="container relative z-10 mx-auto px-6 lg:px-12">
          <div className="site-card grid gap-4 rounded-[28px] border border-white/10 bg-white/[0.035] p-4 lg:grid-cols-[minmax(260px,1fr)_auto]">
            <label className="flex items-center rounded-2xl border border-white/10 bg-[#081321]/55 px-4 focus-within:border-cyan-300/35">
              <Search size={18} className="text-slate-500" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={isVi ? "Tìm kiếm bài viết..." : "Search insights..."}
                className="w-full bg-transparent px-3 py-3 text-sm text-white outline-none placeholder:text-slate-600"
              />
            </label>
            <LayoutGroup id="insights-categories">
            <div className="flex gap-2 overflow-x-auto pb-1 lg:pb-0">
              <button type="button" onClick={() => setCategory("all")} className={`relative isolate whitespace-nowrap rounded-2xl px-4 py-3 text-sm font-semibold transition-colors duration-300 ${category === "all" ? "text-[#071421]" : "border border-white/10 text-slate-300 hover:border-cyan-200/25 hover:text-white"}`}>
                {category === "all" && <motion.span layoutId="insights-category-pill" className="absolute inset-0 -z-10 rounded-2xl bg-cyan-300" transition={{ type: "spring", stiffness: 420, damping: 36 }} />}
                {isVi ? "Tất cả" : "All"}
              </button>
              {insightCategories.map((item) => (
                <button key={item.value} type="button" onClick={() => setCategory(item.value)} className={`relative isolate whitespace-nowrap rounded-2xl px-4 py-3 text-sm font-semibold transition-colors duration-300 ${category === item.value ? "text-[#071421]" : "border border-white/10 text-slate-300 hover:border-cyan-200/25 hover:text-white"}`}>
                  {category === item.value && <motion.span layoutId="insights-category-pill" className="absolute inset-0 -z-10 rounded-2xl bg-cyan-300" transition={{ type: "spring", stiffness: 420, damping: 36 }} />}
                  {item[language] || item.en}
                </button>
              ))}
            </div>
            </LayoutGroup>
          </div>

          {loading ? (
            <div className="ins-grid mt-10">
              {[0, 1, 2, 3].map((item) => <PostSkeleton key={item} />)}
            </div>
          ) : visiblePosts.length === 0 ? (
            <div className="site-card mt-12 rounded-[32px] border border-white/10 bg-white/[0.035] px-7 py-20 text-center">
              <div className="text-2xl font-semibold">{isVi ? "Chưa có bài viết phù hợp" : "No matching insights yet"}</div>
              <p className="mt-3 text-slate-500">{isVi ? "Hãy thử thay đổi từ khóa hoặc chuyên mục." : "Try a different keyword or category."}</p>
            </div>
          ) : (
            <div className="ins-grid mt-10">
              <AnimatePresence mode="popLayout" initial={false}>
              {visiblePosts.map((post, index) => (
                <motion.div
                  key={post.id}
                  layout="position"
                  exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.2 } }}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.45, delay: Math.min(index * 0.05, 0.2) }}
                >
                  <InsightCard
                    post={post}
                    language={language}
                    featuredLabel={isVi ? "Nổi bật" : "Featured"}
                    onPointerEnter={(event) => showGlow(event, coverImage(post.cover_image_url, 420).src)}
                    onPointerLeave={() => setGlow(null)}
                  />
                </motion.div>
              ))}
              </AnimatePresence>
            </div>
          )}
        </div>
      </section>
      <Footer />
    </main>
  );
}
