import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import CoreServicesShowcase from "../components/site/CoreServicesShowcase";
import SiteBackdrop from "../components/site/SiteBackdrop";
import AnimatedCounter from "../components/AnimatedCounter";
import { motion } from "framer-motion";
import { useLanguage } from "../components/LanguageContext";
import { ArrowRight } from "lucide-react";
import SitePhoto from "../components/site/SitePhoto";
import ServiceFan from "../components/site/ServiceFan";
import HomeInsights from "../components/site/HomeInsights";
import { leadership } from "../data/team";
import { photos } from "../data/photos";

const containerClass = "container mx-auto px-6 lg:px-12";

export default function HomePage() {
  const { language } = useLanguage();
  const isVi = language === "vi";

  const insightCards = isVi
    ? [
        {
          title: "Bối cảnh thị trường",
          text: "Doanh nghiệp tại Việt Nam đang vận hành trong môi trường đòi hỏi cao hơn về tài chính, thuế, pháp lý và quản trị ngay từ giai đoạn đầu.",
        },
        {
          title: "Vì sao FACS ra đời",
          text: "FACS được xây dựng để giúp doanh nghiệp thay thế cách quản trị rời rạc bằng một nền tảng chuyên nghiệp, rõ ràng và có khả năng mở rộng.",
        },
        {
          title: "Giá trị mang lại",
          text: "Chúng tôi giúp ban lãnh đạo giảm rủi ro tuân thủ, cải thiện chất lượng ra quyết định và xây dựng hệ thống vận hành hỗ trợ tăng trưởng bền vững.",
        },
      ]
    : [
        {
          title: "Market Context",
          text: "Vietnamese enterprises are operating in a more demanding environment, where finance, tax, legal and governance decisions must be aligned from the beginning.",
        },
        {
          title: "Why FACS Exists",
          text: "FACS was established to help businesses replace fragmented administration with clear, reliable and scalable professional infrastructure.",
        },
        {
          title: "Value Delivered",
          text: "We help management reduce compliance risk, improve decision quality and build operating systems that support sustainable growth.",
        },
      ];

  // Một hàng số liệu duy nhất ở phần đầu trang (không lặp lại ở chỗ khác trên trang chủ).
  const heroStats = [
    ["10+", isVi ? "Năm kinh nghiệm" : "Years of Experience"],
    ["9", isVi ? "Dịch vụ chuyên sâu" : "Core Services"],
    ["8", isVi ? "Lĩnh vực chuyên sâu" : "Industry Sectors"],
  ];

  return (
    <>
      <Navbar />
      <main className="overflow-hidden bg-[radial-gradient(circle_at_top_right,rgba(0,183,255,0.10),transparent_30%),linear-gradient(135deg,#0d1726_0%,#101b2f_48%,#132238_100%)] text-white">
        <section className="relative overflow-hidden border-b border-white/10 py-28 lg:py-32">
          <SiteBackdrop />
          <div className="absolute left-0 top-0 h-[500px] w-[500px] rounded-full bg-cyan-500/10 blur-[120px]" />
          <div className={`${containerClass} relative z-10`}>
            <div className="grid items-center gap-16 lg:grid-cols-[1.02fr_0.98fr] xl:gap-20">
              <motion.div initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.15 }}>
                <h1 className="text-5xl font-bold leading-[1.05] tracking-[-3px] lg:text-7xl">
                  {isVi ? "Nền tảng tài chính chiến lược cho doanh nghiệp hiện đại" : "Strategic Financial Infrastructure for Modern Enterprises"}
                </h1>
                <p className="mt-10 max-w-4xl text-xl leading-relaxed text-slate-400">
                  {isVi
                    ? "FACS là đối tác tư vấn chiến lược toàn diện, cung cấp giải pháp kế toán, thuế, pháp lý và vận hành cho startup, doanh nghiệp vừa và nhỏ, cũng như doanh nghiệp đang tăng trưởng tại Việt Nam."
                    : "FACS is a comprehensive strategic consulting partner providing accounting, taxation, legal and enterprise operational solutions for startups, SMEs and growing businesses in Vietnam."}
                </p>
                <div className="mt-14 grid max-w-2xl grid-cols-3 gap-6 sm:gap-8">
                  {heroStats.map(([value, label]) => (
                    <div key={label} className="min-w-0">
                      <AnimatedCounter value={value} className="text-5xl font-bold" />
                      <div className="mt-3 text-sm leading-snug text-slate-300 md:text-base">{label}</div>
                    </div>
                  ))}
                </div>
                <div className="mt-12 flex flex-col gap-4 sm:flex-row">
                  <Link to="/services" className="site-cta inline-flex items-center justify-center gap-2 rounded-2xl bg-cyan-500 px-7 py-4 font-semibold text-[#06111f] transition-all duration-300 hover:-translate-y-1 hover:bg-cyan-300 hover:shadow-[0_18px_42px_rgba(6,182,212,0.28)]">
                    {isVi ? "Khám phá dịch vụ" : "Explore Services"}<ArrowRight size={18} />
                  </Link>
                  <Link to="/industries" className="inline-flex items-center justify-center rounded-2xl border border-cyan-200/25 bg-white/[0.035] px-7 py-4 font-semibold text-cyan-100 transition-all duration-300 hover:-translate-y-1 hover:border-cyan-300/45 hover:bg-white/[0.07]">
                    {isVi ? "Xem lĩnh vực" : "View Industries"}
                  </Link>
                </div>
              </motion.div>

              <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.9, delay: 0.3 }} className="relative hidden lg:block">
                <SitePhoto photo={photos.homeHero} alt={isVi ? photos.homeHero.altVi : photos.homeHero.alt} priority className="site-photo--hero aspect-[4/5] xl:aspect-[5/6]" sizes="(min-width: 1280px) 560px, (min-width: 1024px) 46vw, 100vw" />
              </motion.div>
            </div>
          </div>
        </section>

        <section className="border-b border-white/10 py-28">
          <div className={containerClass}>
            <div className="grid gap-8 lg:grid-cols-3">
              {insightCards.map((card, i) => (
                <motion.div key={card.title} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.25 }} transition={{ duration: 0.7, delay: i * 0.08 }} className="site-card site-tile h-full rounded-[32px] border border-white/10 bg-white/[0.045] p-8 backdrop-blur-xl transition-all duration-500 hover:-translate-y-1 hover:border-cyan-300/25">
                  <h3 className="text-2xl font-bold">{card.title}</h3>
                  <p className="mt-5 leading-relaxed text-slate-400">{card.text}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        <section className="border-b border-white/10 py-32">
          <div className={containerClass}>
            <div className="grid items-center gap-16 lg:grid-cols-2 xl:gap-20">
              <motion.div initial={{ opacity: 0, x: -40 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, amount: 0.25 }} transition={{ duration: 0.8 }}>
                <h2 className="text-4xl font-bold leading-tight lg:text-5xl">{isVi ? "Kiến tạo nền tảng vận hành doanh nghiệp thông minh hơn" : "Building Smarter Business Infrastructure"}</h2>
                <p className="mt-8 text-lg leading-relaxed text-slate-400">
                  {isVi
                    ? "Chúng tôi thấu hiểu những thách thức doanh nghiệp gặp phải trong tài chính, thuế, tuân thủ pháp lý và quản trị vận hành."
                    : "We understand the challenges businesses face in finance, taxation, legal compliance and operational management."}
                </p>
                <p className="mt-6 text-lg leading-relaxed text-slate-400">
                  {isVi
                    ? "FACS được thành lập để đơn giản hóa sự phức tạp, tối ưu hệ thống và giúp doanh nghiệp tập trung vào tăng trưởng bền vững."
                    : "FACS was established to simplify complexity, optimize systems and empower enterprises to focus on sustainable growth."}
                </p>
              </motion.div>
              <motion.div initial={{ opacity: 0, scale: 0.97 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true, amount: 0.25 }} transition={{ duration: 0.8 }}>
                <SitePhoto photo={photos.homeMission} alt={isVi ? photos.homeMission.altVi : photos.homeMission.alt} className="aspect-[4/3]" sizes="(min-width: 1024px) 45vw, 100vw" />
              </motion.div>
            </div>
          </div>
        </section>

        <CoreServicesShowcase isVi={isVi} />

        <section className="border-b border-white/10 py-20 lg:py-24">
          <div className={containerClass}>
            <div className="max-w-4xl">
              <h2 className="text-4xl font-bold leading-tight lg:text-5xl">{isVi ? "Giải pháp tư vấn tích hợp" : "Integrated Consulting Solutions"}</h2>
              <p className="mt-4 text-lg leading-relaxed text-slate-400">{isVi ? "Chọn một thẻ để xem dịch vụ phù hợp với nhu cầu của doanh nghiệp." : "Pick a card to see the service that fits your business."}</p>
            </div>
            <ServiceFan isVi={isVi} />
          </div>
        </section>

        <HomeInsights isVi={isVi} />

        {/* Liên hệ: đoạn dẫn + "Gặp gỡ đội ngũ" dẫn tới phần ban lãnh đạo ở trang Giới thiệu. */}
        <section className="home-contact py-28 lg:py-32">
          <div className={containerClass}>
            <div className="home-contact__card site-card">
              <div className="home-contact__text">
                <h2 className="text-4xl font-bold leading-tight lg:text-5xl">{isVi ? "Liên hệ với chúng tôi" : "Contact Us"}</h2>
                <p className="mt-6 text-lg leading-relaxed text-slate-400">
                  {isVi
                    ? "Dù doanh nghiệp đang khởi nghiệp, mở rộng hay chuẩn hóa vận hành, đội ngũ chuyên gia FACS luôn sẵn sàng lắng nghe và đồng hành cùng bạn trong từng quyết định về tài chính, thuế và pháp lý."
                    : "Whether you are starting up, scaling or standardizing operations, the FACS team is ready to listen and work alongside you on every financial, tax and legal decision."}
                </p>
              </div>
              <div className="home-contact__people">
                <div className="home-contact__faces" aria-hidden="true">
                  {leadership.map((member) => (
                    <img key={member.slug} src={member.photo} alt="" loading="lazy" decoding="async" />
                  ))}
                </div>
                <Link to="/about#leadership" className="site-cta home-contact__btn">
                  {isVi ? "Gặp gỡ đội ngũ FACS" : "Meet Our People"}
                  <ArrowRight size={18} />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
