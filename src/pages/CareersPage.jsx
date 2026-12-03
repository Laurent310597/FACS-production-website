import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Briefcase, CalendarDays, MapPin } from "lucide-react";
import { Link } from "react-router-dom";
import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import Navbar from "../components/Navbar";
import SitePhoto from "../components/site/SitePhoto";
import { photos } from "../data/photos";
import SiteBackdrop from "../components/site/SiteBackdrop";
import Footer from "../components/Footer";
import { useLanguage } from "../components/LanguageContext";
import {
  formatApplicationDeadline,
  getEmploymentTypeLabel,
  getLocalizedJob,
  getWorkplaceTypeLabel,
} from "../lib/careers";
import { isSupabaseConfigured, supabase } from "../lib/supabaseClient";

// Nhóm bộ lọc = phần đầu của "Bộ phận" trước dấu gạch ngang có khoảng trắng
// (vd. "Tư vấn Thuế – Chuyển giá" thuộc nhóm "Tư vấn Thuế"), lấy trực tiếp từ dữ liệu CMS.
function jobGroup(job, language) {
  const department = getLocalizedJob(job, language).department;
  return department ? department.split(/\s+[–—-]\s+/)[0].trim() : language === "vi" ? "Khác" : "Other";
}

function JobSkeleton() {
  return (
    <div className="site-card rounded-[32px] border border-white/10 bg-white/[0.04] p-8 lg:p-10">
      <div className="h-4 w-36 site-skeleton rounded-full bg-white/[0.08]" />
      <div className="mt-5 h-8 w-3/4 site-skeleton rounded-full bg-white/[0.08]" />
      <div className="mt-5 h-4 w-full site-skeleton rounded-full bg-white/[0.06]" />
      <div className="mt-3 h-4 w-2/3 site-skeleton rounded-full bg-white/[0.06]" />
    </div>
  );
}

export default function CareersPage() {
  const { language } = useLanguage();
  const isVi = language === "vi";
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [group, setGroup] = useState("all");

  useEffect(() => {
    let active = true;

    const fetchJobs = async (showLoading = false) => {
      if (!supabase) {
        setJobs([]);
        setLoading(false);
        return;
      }

      if (showLoading) setLoading(true);
      const { data, error } = await supabase
        .from("job_posts")
        .select("*")
        .eq("status", "published")
        .lte("published_at", new Date().toISOString())
        .order("published_at", { ascending: false });

      if (!active) return;
      if (error) {
        console.error("Unable to load career opportunities:", error);
        setJobs([]);
      } else {
        setJobs(data || []);
      }
      setLoading(false);
    };

    const refreshOnFocus = () => fetchJobs(false);
    fetchJobs(true);
    const refreshTimer = window.setInterval(() => fetchJobs(false), 60000);
    window.addEventListener("focus", refreshOnFocus);

    return () => {
      active = false;
      window.clearInterval(refreshTimer);
      window.removeEventListener("focus", refreshOnFocus);
    };
  }, []);


  const groups = useMemo(() => {
    const counts = new Map();
    jobs.forEach((job) => {
      const key = jobGroup(job, language);
      counts.set(key, (counts.get(key) || 0) + 1);
    });
    return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], language));
  }, [jobs, language]);
  // Đổi ngôn ngữ làm tên nhóm đổi theo: nhóm không còn tồn tại thì quay về "Tất cả".
  const activeGroup = groups.some(([key]) => key === group) ? group : "all";
  const visibleJobs = activeGroup === "all" ? jobs : jobs.filter((job) => jobGroup(job, language) === activeGroup);
  return (
    <>
      <Navbar />
      <main className="overflow-hidden bg-[radial-gradient(circle_at_top_right,rgba(0,183,255,0.10),transparent_30%),linear-gradient(135deg,#0d1726_0%,#101b2f_48%,#132238_100%)] text-white">
        <section className="overflow-hidden relative border-b border-white/10 py-32"><SiteBackdrop />
          <div className="absolute left-0 top-0 h-[500px] w-[500px] rounded-full bg-cyan-500/10 blur-[120px]" />
          <div className="container relative z-10 mx-auto px-6 lg:px-12">
            <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] xl:gap-16">
            <div>
              <h1 className="text-balance text-5xl font-bold leading-[1.05] tracking-[-3px] lg:text-7xl">
                {isVi ? "Kiến tạo tương lai cùng FACS" : "Build the Future with FACS"}
              </h1>
              <p className="mt-10 max-w-4xl text-pretty text-xl leading-relaxed text-slate-400">
                {isVi
                  ? "Gia nhập môi trường tư vấn hiện đại, nơi đề cao đổi mới, tư duy chiến lược và sự phát triển nghề nghiệp bền vững."
                  : "Join a modern consulting environment focused on innovation, strategic thinking and sustainable professional growth."}
              </p>
            </div>
              <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.8, delay: 0.15 }}>
                <SitePhoto photo={photos.careersHero} alt={isVi ? photos.careersHero.altVi : photos.careersHero.alt} priority className="site-photo--hero aspect-[16/10] lg:aspect-[4/3]" sizes="(min-width: 1280px) 540px, (min-width: 1024px) 44vw, 100vw" />
              </motion.div>
            </div>
          </div>
        </section>

        <section className="border-b border-white/10 py-32">
          <div className="container mx-auto px-6 lg:px-12">
            <div className="grid gap-8 lg:grid-cols-3">
              {[
                {
                  title: isVi ? "Đổi mới" : "Innovation",
                  desc: isVi
                    ? "Chúng tôi thúc đẩy hệ thống hiện đại, chuyển đổi số và cải tiến liên tục."
                    : "We embrace modern systems, digital transformation and continuous improvement.",
                },
                {
                  title: isVi ? "Chuyên nghiệp" : "Professionalism",
                  desc: isVi
                    ? "Chúng tôi duy trì tiêu chuẩn cao về chuyên môn, đạo đức và chất lượng tư vấn."
                    : "We maintain high standards in expertise, ethics and enterprise consulting.",
                },
                {
                  title: isVi ? "Phát triển" : "Growth",
                  desc: isVi
                    ? "Chúng tôi đầu tư vào học tập, năng lực lãnh đạo và lộ trình nghề nghiệp dài hạn."
                    : "We invest in learning, leadership development and long-term career growth.",
                },
              ].map((item) => (
                <motion.div
                  key={item.title} 
                  className="site-card site-tile rounded-[32px] border border-white/10 bg-white/[0.045] p-10 transition-all duration-300 hover:border-cyan-300/25 hover:shadow-[0_0_42px_rgba(34,211,238,0.12)]"
                >
                  <h3 className="text-3xl font-bold">{item.title}</h3>
                  <p className="mt-6 text-pretty text-lg leading-relaxed text-slate-400">{item.desc}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        <section className="border-b border-white/10 py-32">
          <div className="container mx-auto px-6 lg:px-12">
            <div className="max-w-4xl">
              <h2 className="text-balance text-4xl font-bold leading-tight lg:text-5xl">
                {isVi ? "Khám phá cơ hội nghề nghiệp" : "Explore Career Opportunities"}
              </h2>
            </div>

            {!loading && jobs.length > 0 && (
              <LayoutGroup id="career-groups">
                <div className="job-filter mt-10" role="group" aria-label={isVi ? "Lọc vị trí theo lĩnh vực" : "Filter positions by practice"}>
                  {[["all", isVi ? "Tất cả vị trí" : "All Positions", jobs.length], ...groups.map(([key, count]) => [key, key, count])].map(([key, label, count]) => {
                    const on = activeGroup === key;
                    return (
                      <button key={key} type="button" aria-pressed={on} onClick={() => setGroup(key)} className={`job-filter__chip${on ? " is-on" : ""}`}>
                        {on && <motion.span layoutId="career-group-pill" className="job-filter__pill" transition={{ type: "spring", stiffness: 420, damping: 36 }} />}
                        <span className="job-filter__label">{label}</span>
                        <span className="job-filter__count" aria-label={isVi ? `${count} vị trí đang mở` : `${count} open ${count === 1 ? "position" : "positions"}`}>{count}</span>
                      </button>
                    );
                  })}
                </div>
              </LayoutGroup>
            )}

            {loading ? (
              <div className="mt-16 grid gap-7 lg:grid-cols-2">
                {[0, 1].map((item) => <JobSkeleton key={item} />)}
              </div>
            ) : jobs.length === 0 ? (
              <div className="site-card mt-16 rounded-[36px] border border-white/10 bg-white/[0.035] px-7 py-16 text-center md:px-12 md:py-20">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-200/15 bg-cyan-300/8 text-cyan-200">
                  <Briefcase size={27} />
                </div>
                <h3 className="mt-6 text-2xl font-semibold md:text-3xl">
                  {isVi ? "Hiện chưa có vị trí tuyển dụng đang mở" : "There are currently no open positions"}
                </h3>
                <p className="mx-auto mt-4 max-w-2xl leading-relaxed text-slate-400">
                  {isVi
                    ? "FACS luôn chào đón những hồ sơ phù hợp. Bạn có thể gửi CV để chúng tôi chủ động liên hệ khi có cơ hội phù hợp với kinh nghiệm và định hướng của bạn."
                    : "FACS always welcomes strong profiles. You may submit your CV, and we will contact you when a suitable opportunity aligns with your experience and career direction."}
                </p>
                <Link
                  to="/careers/apply"
                  className="mt-8 inline-flex items-center gap-2 rounded-2xl border border-cyan-300/25 px-6 py-3 font-semibold text-cyan-100 transition hover:-translate-y-0.5 hover:bg-cyan-300/10"
                >
                  {isVi ? "Gửi hồ sơ ứng tuyển" : "Submit Your CV"} <ArrowRight size={17} />
                </Link>
              </div>
            ) : (
              <div className="mt-8 space-y-7">
                <AnimatePresence mode="popLayout" initial={false}>
                {visibleJobs.map((job, index) => {
                  const localized = getLocalizedJob(job, language);
                  const deadline = formatApplicationDeadline(job.application_deadline, language);

                  return (
                    <motion.article
                      key={job.id}
                      layout="position"
                      exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.2 } }}
                      initial={{ opacity: 0, y: 22 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.15 }}
                      transition={{ duration: 0.5, delay: Math.min(index * 0.06, 0.24) }} 
                      className="site-card site-tile rounded-[32px] border border-white/10 bg-white/[0.045] p-8 transition-all duration-300 hover:border-cyan-300/25 hover:shadow-[0_0_42px_rgba(34,211,238,0.12)] lg:p-10"
                    >
                      <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
                        <div className="min-w-0">
                          {localized.department && <div className="text-sm font-semibold uppercase tracking-[0.16em] text-cyan-300">{localized.department}</div>}
                          <h3 className="mt-3 text-balance text-3xl font-semibold">{localized.title}</h3>
                          <div className="mt-5 flex flex-wrap gap-x-5 gap-y-3 text-sm text-slate-400">
                            {localized.location && <span className="inline-flex items-center gap-2"><MapPin size={16} /> {localized.location}</span>}
                            <span className="inline-flex items-center gap-2"><Briefcase size={16} /> {getEmploymentTypeLabel(job.employment_type, language)} · {getWorkplaceTypeLabel(job.workplace_type, language)}</span>
                            {deadline && <span className="inline-flex items-center gap-2"><CalendarDays size={16} /> {isVi ? "Hạn ứng tuyển" : "Apply by"}: {deadline}</span>}
                          </div>
                          {localized.summary && <p className="mt-5 max-w-4xl leading-relaxed text-slate-400">{localized.summary}</p>}
                        </div>
                        <Link
                          to={`/careers/${job.slug}`}
                          className="site-btn inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-2xl border border-cyan-200/25 bg-white/[0.035] px-7 py-4 font-semibold text-cyan-100 transition-all duration-300 hover:-translate-y-1 hover:border-cyan-300/45 hover:bg-white/[0.07] lg:self-center"
                        >
                          {isVi ? "Xem chi tiết" : "More Details"} <ArrowRight size={18} />
                        </Link>
                      </div>
                    </motion.article>
                  );
                })}
                </AnimatePresence>
              </div>
            )}
          </div>
        </section>

        <section className="py-32">
          <div className="container mx-auto px-6 lg:px-12">
            <div className="site-card overflow-hidden rounded-[48px] border border-white/10 bg-gradient-to-br from-cyan-500/10 to-blue-600/10 p-8 backdrop-blur-xl sm:p-12 lg:p-14 xl:p-16">
              <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.92fr)] xl:gap-14">
              <div className="max-w-2xl">
                <h2 className="text-balance text-4xl font-bold leading-tight lg:text-6xl">
                  {isVi ? "Định hình tương lai của ngành tư vấn doanh nghiệp" : "Shape the Future of Enterprise Consulting"}
                </h2>
                <p className="mt-8 text-pretty text-lg leading-relaxed text-slate-300">
                  {isVi
                    ? "Phát triển sự nghiệp trong môi trường tư vấn hiện đại, tập trung vào tác động thực tiễn, đổi mới và tăng trưởng bền vững."
                    : "Build your career in a modern consulting environment focused on impact, innovation and sustainable growth."}
                </p>
                <Link to="/careers/apply" className="site-cta mt-10 inline-flex rounded-2xl bg-cyan-500 px-8 py-4 transition-all hover:-translate-y-1 hover:bg-cyan-400 hover:shadow-[0_0_30px_rgba(34,211,238,0.20)]">
                  {isVi ? "Gửi hồ sơ ứng tuyển" : "Submit Your CV"}
                </Link>
              </div>
              <SitePhoto photo={photos.careersCta} alt={isVi ? photos.careersCta.altVi : photos.careersCta.alt} className="aspect-[4/3] lg:aspect-[5/4]" sizes="(min-width: 1024px) 40vw, 100vw" />
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
