import Navbar from "../components/Navbar";
import SiteBackdrop from "../components/site/SiteBackdrop";
import Footer from "../components/Footer";
import AnimatedCounter from "../components/AnimatedCounter";

import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";

import { Link, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { getServiceContent, services } from "../data/services";
import { useLanguage } from "../components/LanguageContext";
import AmpTitle from "../components/site/AmpTitle";

export default function ServicesPage() {
  const location = useLocation();
  const { language } = useLanguage();
  const isVi = language === "vi";

  // Bản đồ dịch vụ ở phần đầu trang: 9 dịch vụ chia 3 nhóm, bấm để tới thẻ chi tiết bên dưới.
  const serviceGroups = [
    { title: isVi ? "Kế toán, thuế và nhân sự" : "Accounting, Tax and Payroll", slugs: ["accounting-reports", "tax-compliance", "payroll-insurance"] },
    { title: isVi ? "Pháp lý, quản trị và kiểm toán" : "Legal, Governance and Audit", slugs: ["corporate-legal", "enterprise-governance", "audit-assurance-support"] },
    { title: isVi ? "Hệ thống, đào tạo và hỗ trợ" : "Systems, Training and Support", slugs: ["erp-consulting-implementation", "internal-training", "tailored-business-support"] },
  ];

  useEffect(() => {
    if (!location.hash) return;
    const id = decodeURIComponent(location.hash.slice(1));
    const timer = window.setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 120);
    return () => window.clearTimeout(timer);
  }, [location.hash]);

  return (
    <>
      <Navbar />

      <main className="bg-[radial-gradient(circle_at_top_right,rgba(0,183,255,0.10),transparent_30%),linear-gradient(135deg,#0d1726_0%,#101b2f_48%,#132238_100%)] text-white overflow-hidden">

        {/* HERO */}
        <section className="relative py-32 border-b border-white/10 overflow-hidden"><SiteBackdrop />

          <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/5 via-transparent to-blue-500/5"></div>

          <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-cyan-500/10 blur-[120px] rounded-full"></div>

          <div className="container mx-auto px-6 lg:px-12 relative z-10">

            <div className="grid lg:grid-cols-2 gap-20 items-center">

              {/* LEFT */}
              <motion.div
                initial={{
                  opacity: 0,
                  y: 40,
                }}

                animate={{
                  opacity: 1,
                  y: 0,
                }}

                transition={{
                  duration: 0.8,
                }}
              >


                <h1 className="text-5xl lg:text-7xl font-bold leading-[1.05] tracking-[-3px]">

                  Integrated Consulting
                  Infrastructure

                </h1>

                <p className="mt-10 text-slate-400 text-xl leading-relaxed">

                  Comprehensive accounting, taxation, legal, audit, ERP and operational consulting solutions designed for modern enterprises.

                </p>

                {/* STATS */}
                <div className="mt-12 flex gap-12">

                  <div>

                    <AnimatedCounter value="9" className="text-5xl font-bold" />

                    <div className="mt-2 text-slate-400">
                      Service Pillars
                    </div>

                  </div>

                  <div>

                    <AnimatedCounter value="360°" className="text-5xl font-bold" />

                    <div className="mt-2 text-slate-400">
                      Advisory Coverage
                    </div>

                  </div>

                </div>

              </motion.div>

              {/* RIGHT VISUAL */}
              <motion.div
                initial={{
                  opacity: 0,
                  scale: 0.95,
                }}

                animate={{
                  opacity: 1,
                  scale: 1,
                }}

                transition={{
                  duration: 0.8,
                }}

                className="relative"
              >

                <nav className="svc-map site-card" aria-label={isVi ? "Bản đồ dịch vụ" : "Service map"}>
                  {serviceGroups.map((group) => (
                    <div key={group.title} className="svc-map__group">
                      <div className="svc-map__title">{group.title}</div>
                      <ul className="svc-map__list">
                        {group.slugs.map((slug) => {
                          const service = services.find((item) => item.slug === slug);
                          if (!service) return null;
                          const Icon = service.icon;
                          return (
                            <li key={slug}>
                              <Link to={{ hash: slug }} className="svc-map__item">
                                <span className="svc-map__icon"><Icon size={18} strokeWidth={1.9} /></span>
                                <span className="svc-map__name">{getServiceContent(service, isVi).title}</span>
                                <ArrowRight size={16} className="svc-map__arrow" aria-hidden="true" />
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ))}
                </nav>

              </motion.div>

            </div>

          </div>

        </section>

        {/* SERVICES GRID */}
        <section className="py-32 border-b border-white/10">

          <div className="container mx-auto px-6 lg:px-12">

            <div className="max-w-4xl">


              <h2 className="text-4xl lg:text-5xl font-bold leading-tight">

                Enterprise Consulting
                Solutions

              </h2>

            </div>

            <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-8 mt-20">

              {services.map((service) => {
                const Icon = service.icon;
                const serviceContent = getServiceContent(service, isVi);

                return (
                  <motion.div
                    id={service.slug}
                    key={service.slug} 
                    transition={{
                      duration: 0.3,
                    }}
                    className="site-card site-tile group rounded-[32px] border border-white/10 bg-white/[0.045] backdrop-blur-xl p-10 hover:border-cyan-400/30 hover:bg-white/[0.055] hover:shadow-[0_24px_80px_rgba(8,145,178,0.12)] transition-all duration-500"
                  >

                    <div className="w-16 h-16 rounded-2xl bg-cyan-500/10 flex items-center justify-center transition-all duration-500 group-hover:scale-110 group-hover:bg-cyan-500/15">

                      <Icon
                        size={30}
                        className="text-cyan-400"
                      />

                    </div>

                    <h3 className="mt-8 text-3xl font-semibold leading-snug">
                      <AmpTitle text={serviceContent.title} />
                    </h3>

                    <p className="mt-6 text-slate-400 leading-relaxed text-lg">
                      {serviceContent.desc}
                    </p>

                    <Link to={`/services/${service.slug}`} className="site-more mt-10">
                      {isVi ? "Tìm hiểu thêm" : "Learn More"}
                      <ArrowRight size={16} aria-hidden="true" />
                    </Link>

                  </motion.div>
                );
              })}

            </div>

          </div>

        </section>

        {/* PROCESS */}
        <section className="py-32 border-b border-white/10">

          <div className="container mx-auto px-6 lg:px-12">

            <h2 className="max-w-3xl text-4xl lg:text-5xl font-bold leading-tight">
              {isVi ? "Quy trình đồng hành cùng doanh nghiệp" : "How We Work with You"}
            </h2>

            {/* Dòng thời gian: các bước nối liền nhau (số thứ tự có nghĩa vì đây là trình tự thực hiện). */}
            <ol className="svc-timeline">
              {[
                {
                  number: "01",
                  title: "Assessment",
                  desc: "Analyze enterprise operations, compliance status and organizational structure.",
                },
                {
                  number: "02",
                  title: "Implementation",
                  desc: "Build scalable accounting, taxation and governance systems.",
                },
                {
                  number: "03",
                  title: "Optimization",
                  desc: "Continuously improve efficiency, transparency and operational performance.",
                },
              ].map((item) => (
                <li key={item.number} className="svc-timeline__step">
                  <span className="svc-timeline__node" aria-hidden="true">{item.number}</span>
                  <h3 className="svc-timeline__title">{item.title}</h3>
                  <p className="svc-timeline__desc">{item.desc}</p>
                </li>
              ))}
            </ol>

          </div>

        </section>

        {/* CTA */}
        <section className="py-32">

          <div className="container mx-auto px-6 lg:px-12">

            <div className="site-card rounded-[48px] border border-white/10 bg-gradient-to-br from-cyan-500/10 to-blue-600/10 p-12 lg:p-24 backdrop-blur-xl">

              <div className="max-w-3xl">


                <h2 className="text-4xl lg:text-6xl font-bold leading-tight">

                  Build Smarter
                  Business Operations

                </h2>

                <p className="mt-8 text-slate-300 text-lg leading-relaxed">

                  Partner with FACS to modernize your financial and operational infrastructure.

                </p>

                <Link to="/contact" className="site-cta inline-flex mt-10 px-8 py-4 rounded-2xl bg-cyan-500 hover:bg-cyan-400 hover:-translate-y-1 transition-all duration-300 text-[#06111f] font-semibold hover:shadow-[0_18px_42px_rgba(6,182,212,0.26)]">

                  Schedule Consultation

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