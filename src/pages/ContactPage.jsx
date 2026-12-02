import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { CheckCircle2, Loader2, Mail, MapPin, Phone } from "lucide-react";
import Navbar from "../components/Navbar";
import SitePhoto from "../components/site/SitePhoto";
import { photos } from "../data/photos";
import Footer from "../components/Footer";
import { useToast } from "../components/admin/ui/toastContext";
import SiteBackdrop from "../components/site/SiteBackdrop";
import { useLanguage } from "../components/LanguageContext";
import { newSubmissionKey, submitWebsiteForm } from "../lib/formSubmissions";
import { getServiceContent, serviceGroups, services } from "../data/services";

// Ô nhập có nhãn nổi: nhãn nằm trong ô, thu nhỏ lên mép trên khi đang nhập hoặc đã có nội dung.
function Field({ label, as: Control = "input", className = "", children, ...props }) {
  return (
    <label className={`site-field ${Control === "textarea" ? "site-field--area" : ""} ${Control === "select" ? "site-field--select" : ""} ${className}`}>
      <Control {...props} {...(Control === "select" ? {} : { placeholder: " " })} className="site-field__control">
        {children}
      </Control>
      <span className="site-field__label">{label}</span>
    </label>
  );
}

export default function ContactPage() {
  const { language } = useLanguage();
  const toast = useToast();
  const isVi = language === "vi";
  const submissionKey = useRef(newSubmissionKey());
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;
    const formElement = event.currentTarget;
    setSubmitting(true);
    setError("");
    try {
      await submitWebsiteForm(formElement, {
        type: "contact",
        language,
        submissionKey: submissionKey.current,
      });
      setSuccess(true);
      toast.success(language === "vi" ? "Đã gửi yêu cầu. FACS sẽ liên hệ lại với bạn sớm." : "Inquiry sent. FACS will get back to you shortly.");
      submissionKey.current = newSubmissionKey();
      formElement.reset();
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Navbar />
      <main className="overflow-hidden bg-[radial-gradient(circle_at_top_right,rgba(0,183,255,0.10),transparent_30%),linear-gradient(135deg,#0d1726_0%,#101b2f_48%,#132238_100%)] text-white">
        <section className="relative overflow-hidden border-b border-white/10 py-32">
          <SiteBackdrop />
          <div className="absolute left-0 top-0 h-[500px] w-[500px] rounded-full bg-cyan-500/10 blur-[120px]" />
          <div className="container relative z-10 mx-auto px-6 lg:px-12">
            <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] xl:gap-16">
            <div>
              <h1 className="text-5xl font-bold leading-[1.05] tracking-[-3px] text-balance lg:text-7xl">{isVi ? "Cùng kiến tạo giá trị bền vững" : "Let’s Build Together"}</h1>
              <p className="mt-10 max-w-4xl text-xl leading-relaxed text-slate-400">
                {isVi ? "Liên hệ FACS để được tư vấn các giải pháp chiến lược về tài chính, thuế, pháp lý và vận hành doanh nghiệp." : "Contact FACS for strategic financial, taxation, legal and enterprise consulting solutions."}
              </p>
            </div>
              <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.8, delay: 0.15 }}>
                <SitePhoto photo={photos.contactHero} alt={isVi ? photos.contactHero.altVi : photos.contactHero.alt} priority frost className="site-photo--hero aspect-[16/10] lg:aspect-[4/3]" sizes="(min-width: 1280px) 540px, (min-width: 1024px) 44vw, 100vw" />
              </motion.div>
            </div>
          </div>
        </section>

        <section className="border-b border-white/10 py-24 lg:py-32">
          <div className="container mx-auto px-6 lg:px-12">
            <div className="grid gap-20 lg:grid-cols-2">
              <motion.div initial={{ opacity: 0, x: -40 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, amount: 0.25 }} transition={{ duration: 0.8 }}>
                <h2 className="text-4xl font-bold">{isVi ? "Gửi thông tin tư vấn" : "Send Inquiry"}</h2>
                {success ? (
                  <div className="site-card mt-10 rounded-[32px] border border-emerald-300/20 bg-emerald-300/8 p-8">
                    <CheckCircle2 className="text-emerald-300" size={42} />
                    <h3 className="mt-5 text-2xl font-bold">{isVi ? "FACS đã nhận được yêu cầu của bạn" : "FACS has received your inquiry"}</h3>
                    <p className="mt-3 leading-relaxed text-slate-300">{isVi ? "Email xác nhận sẽ được gửi tới địa chỉ bạn đã cung cấp. FACS sẽ sớm liên hệ lại với bạn trong thời gian gần nhất." : "A confirmation email will be sent to the address provided. FACS will get back to you as soon as possible."}</p>
                    <button type="button" onClick={() => setSuccess(false)} className="mt-6 rounded-2xl border border-white/15 px-5 py-3 font-semibold text-cyan-200">{isVi ? "Gửi yêu cầu khác" : "Send another inquiry"}</button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="mt-10 space-y-5">
                    <Field name="full_name" required type="text" autoComplete="name" label={isVi ? "Họ và tên *" : "Your Name *"} />
                    <div className="grid gap-5 md:grid-cols-2">
                      <Field name="email" required type="email" autoComplete="email" label={isVi ? "Địa chỉ email *" : "Email Address *"} />
                      <Field name="phone" type="tel" autoComplete="tel" label={isVi ? "Số điện thoại" : "Phone Number"} />
                      <Field name="company_name" type="text" autoComplete="organization" label={isVi ? "Công ty" : "Company"} />
                      <Field as="select" name="service_interest" defaultValue="" label={isVi ? "Dịch vụ quan tâm" : "Service of Interest"}>
                        <option value="">{isVi ? "Chọn dịch vụ" : "Select a service"}</option>
                        {serviceGroups.map((group) => (
                          <optgroup key={group.key} label={isVi ? group.titleVi : group.title}>
                            {group.slugs.map((slug) => {
                              const title = getServiceContent(services.find((service) => service.slug === slug), isVi).title;
                              return <option key={slug} value={title}>{title}</option>;
                            })}
                          </optgroup>
                        ))}
                        <option value={isVi ? "Khác" : "Other"}>{isVi ? "Khác / chưa xác định" : "Other / not sure yet"}</option>
                      </Field>
                    </div>
                    <Field as="textarea" name="message" required rows="6" label={isVi ? "Nội dung cần tư vấn *" : "Message *"} />
                    <label className="site-consent">
                      <input name="consent" required type="checkbox" className="site-check" />
                      <span>{isVi ? "Tôi đồng ý để FACS thu thập và xử lý thông tin nhằm phản hồi yêu cầu này." : "I consent to FACS collecting and processing my information to respond to this inquiry."} <Link to="/privacy" className="site-consent__link">{isVi ? "Chính sách bảo mật" : "Privacy Policy"}</Link></span>
                    </label>
                    <input name="website" tabIndex="-1" autoComplete="off" aria-hidden="true" className="absolute -left-[10000px] h-px w-px opacity-0" />
                    {error && <div className="rounded-2xl border border-red-300/20 bg-red-400/8 px-5 py-4 text-sm text-red-200">{error}</div>}
                    <button disabled={submitting} type="submit" className="site-cta inline-flex items-center gap-2 rounded-2xl bg-cyan-500 px-8 py-4 font-semibold text-[#06111f] transition-all hover:-translate-y-1 hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-60">
                      {submitting && <Loader2 size={18} className="animate-spin" />}{submitting ? (isVi ? "Đang gửi..." : "Sending...") : (isVi ? "Gửi yêu cầu" : "Send Message")}
                    </button>
                    <p className="text-sm leading-relaxed text-slate-500">{isVi ? "Sau khi gửi, FACS sẽ lưu yêu cầu và gửi email xác nhận tự động cho bạn." : "After submission, FACS will save your inquiry and send you an automatic confirmation email."}</p>
                  </form>
                )}
              </motion.div>

              <motion.div initial={{ opacity: 0, x: 40 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, amount: 0.25 }} transition={{ duration: 0.8 }}>
                <div className="site-card rounded-[40px] border border-white/10 bg-white/[0.045] p-10 backdrop-blur-xl">
                  <div className="space-y-8">
                    {[
                      [Phone, isVi ? "Điện thoại" : "Hotline", "(+84) 972 798 424"],
                      [Mail, "Email", "contact@facs.vn"],
                      [MapPin, isVi ? "Văn phòng chính" : "Head Office", isVi ? "31/3A Nguyễn Văn Lạc, Phường Thạnh Mỹ Tây, Thành phố Hồ Chí Minh" : "31/3A Nguyen Van Lac Street, Thanh My Tay Ward, Ho Chi Minh City, Vietnam"],
                      [MapPin, isVi ? "Văn phòng chi nhánh" : "Branch Office", isVi ? "309 Bạch Đằng, Phường Gia Định, Thành phố Hồ Chí Minh" : "309 Bach Dang Street, Gia Dinh Ward, Ho Chi Minh City, Vietnam"],
                    ].map(([Icon, label, value]) => (
                      <div key={`${label}-${value}`} className="site-card site-tile flex gap-4 rounded-3xl border border-white/10 bg-[#111827]/60 p-5 transition-all hover:border-cyan-300/25 hover:bg-white/[0.055]">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-cyan-500/10 text-cyan-300"><Icon size={22} /></div>
                        <div><div className="text-slate-400">{label}</div><div className="mt-2 text-lg font-semibold leading-relaxed text-slate-100">{value}</div></div>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
