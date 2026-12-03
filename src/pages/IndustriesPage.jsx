import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import Navbar from "../components/Navbar";
import SiteBackdrop from "../components/site/SiteBackdrop";
import Footer from "../components/Footer";
import { industries } from "../data/industries";
import { useLanguage } from "../components/LanguageContext";
import AmpTitle from "../components/site/AmpTitle";
import SitePhoto from "../components/site/SitePhoto";
import { industryPhotos, photos } from "../data/photos";
import { ArrowRight } from "lucide-react";

export default function IndustriesPage() {
  const { language } = useLanguage();
  const isVi = language === "vi";

  return (
    <>
      <Navbar />

      <main className="bg-[radial-gradient(circle_at_top_right,rgba(0,183,255,0.10),transparent_30%),linear-gradient(135deg,#0d1726_0%,#101b2f_48%,#132238_100%)] text-white overflow-hidden">
        {/* HERO */}
        <section className="overflow-hidden relative py-32 border-b border-white/10"><SiteBackdrop />
          <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-cyan-500/10 blur-[120px] rounded-full" />

          <div className="container mx-auto px-6 lg:px-12 relative z-10">
            <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] xl:gap-16">
            <div>

              <h1 className="text-5xl lg:text-7xl font-bold leading-[1.05] tracking-[-3px]">
                {isVi ? "Chuyên môn sâu theo từng lĩnh vực" : "Specialized Expertise Across Industries"}
              </h1>

              <p className="mt-10 text-slate-400 text-xl leading-relaxed max-w-4xl">
                {isVi
                  ? "FACS cung cấp nền tảng tư vấn tài chính, thuế và pháp lý được thiết kế phù hợp với từng lĩnh vực doanh nghiệp tại Việt Nam."
                  : "FACS delivers tailored financial, taxation and legal consulting infrastructure across diverse industries and enterprise sectors."}
              </p>
            </div>
              <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.8, delay: 0.15 }}>
                <SitePhoto photo={photos.industriesHero} alt={isVi ? photos.industriesHero.altVi : photos.industriesHero.alt} priority className="site-photo--hero aspect-[16/10] lg:aspect-[4/3]" sizes="(min-width: 1280px) 540px, (min-width: 1024px) 44vw, 100vw" />
              </motion.div>
            </div>
          </div>
        </section>

        {/* GRID */}
        <section className="py-32 border-b border-white/10">
          <div className="container mx-auto px-6 lg:px-12">
            <div className="grid auto-rows-fr md:grid-cols-2 xl:grid-cols-4 gap-8">
              {industries.map((industry) => {
                const Icon = industry.icon;

                return (
                  <motion.div
                    key={industry.slug} 
                    transition={{ duration: 0.3 }}
                    className="site-card site-tile ind-tile group overflow-hidden rounded-[32px] border border-white/10 bg-white/[0.045] backdrop-blur-xl hover:border-cyan-400/25 hover:bg-white/[0.055] hover:shadow-[0_26px_80px_rgba(8,145,178,0.12)] transition-all duration-500"
                  >
                    <Link to={`/industries/${industry.slug}`} className="flex h-full flex-col">
                      {/* Ảnh ngành + biểu tượng nổi ở mép dưới ảnh */}
                      <div className="ind-tile__media">
                        <SitePhoto photo={industryPhotos[industry.slug]} alt={isVi ? industry.titleVi : industry.title} className="ind-tile__photo" tilt={false} sizes="(min-width: 1280px) 300px, (min-width: 768px) 45vw, 100vw" />
                        <div className="ind-tile__icon w-14 h-14 rounded-2xl bg-cyan-500/10 flex items-center justify-center">
                          <Icon size={26} className="text-cyan-400" />
                        </div>
                      </div>

                      <div className="flex flex-1 flex-col px-7 pb-7">
                      <h3 className="mt-6 text-2xl font-semibold leading-snug">
                        <AmpTitle text={isVi ? industry.titleVi : industry.title} keepWords={isVi} />
                      </h3>

                      <p className="mt-5 text-slate-400 leading-relaxed">
                        {isVi ? industry.descVi : industry.desc}
                      </p>

                      <div className="site-more mt-auto pt-7">
                        {isVi ? "Tìm hiểu thêm" : "Learn More"}
                        <ArrowRight size={16} aria-hidden="true" />
                      </div>
                      </div>
                    </Link>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="py-32">
          <div className="container mx-auto px-6 lg:px-12">
            <div className="site-card overflow-hidden rounded-[48px] border border-white/10 bg-gradient-to-br from-cyan-500/10 to-blue-600/10 p-8 backdrop-blur-xl sm:p-12 lg:p-14 xl:p-16">
              <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.92fr)] xl:gap-14">
              <div className="max-w-2xl">

                <h2 className="text-4xl lg:text-6xl font-bold leading-tight">
                  {isVi ? "Giải pháp hiện đại cho doanh nghiệp hiện đại" : "Modern Solutions for Modern Enterprises"}
                </h2>

                <p className="mt-8 text-slate-300 text-lg leading-relaxed">
                  {isVi
                    ? "Đồng hành cùng FACS để xây dựng hệ thống tài chính, thuế và vận hành có khả năng mở rộng, phù hợp với đặc thù ngành nghề của doanh nghiệp."
                    : "Partner with FACS to build scalable operational and financial systems tailored to your industry."}
                </p>

                <Link to="/contact" className="site-cta inline-flex mt-10 px-8 py-4 rounded-2xl bg-cyan-500 hover:bg-cyan-400 hover:-translate-y-1 transition-all duration-300 text-[#06111f] font-semibold hover:shadow-[0_18px_42px_rgba(6,182,212,0.26)]">
                  {isVi ? "Trao đổi cùng FACS" : "Talk with FACS"}
                </Link>
              </div>
              <SitePhoto photo={photos.industriesCta} alt={isVi ? photos.industriesCta.altVi : photos.industriesCta.alt} className="aspect-[4/3] lg:aspect-[5/4]" sizes="(min-width: 1024px) 40vw, 100vw" />
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
