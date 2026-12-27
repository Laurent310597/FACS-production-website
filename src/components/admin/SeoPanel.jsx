import { useState } from "react";
import { CheckCircle2, CircleAlert, ImageOff } from "lucide-react";
import { clip, seoChecks, shareFields } from "../../lib/postSeo";
import { card, input, label } from "./ui/styles";

const TABS = [["google", "Google"], ["social", "Facebook, LinkedIn"]];

/** Soạn SEO title / Meta description, xem trước trên Google và mạng xã hội, kèm các mục còn thiếu. */
export default function SeoPanel({ form, language, onChange }) {
  const [tab, setTab] = useState("google");
  const fields = shareFields(form, language);
  const checks = seoChecks(form, language);
  const missing = checks.filter((item) => !item.ok);
  const url = `facs.vn › insights › ${fields.slug || "duong-dan-bai-viet"}`;
  const title = fields.title || "Bài viết chưa có tiêu đề";
  const description = fields.description || "Chưa có mô tả.";
  const languageName = language === "vi" ? "Tiếng Việt" : "English";

  return (
    <section className={card} aria-labelledby="seo-panel-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="seo-panel-title" className="text-xl font-semibold">SEO và chia sẻ link · {languageName}</h2>
          <p className="mt-1 text-sm text-ink-3">Bài viết sẽ hiện như thế này trên Google và khi gửi link. Không bắt buộc để đăng bài.</p>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${missing.length ? "bg-amber-300/10 text-amber-200" : "bg-emerald-300/10 text-emerald-200"}`}>
          {missing.length ? `Còn ${missing.length} mục nên bổ sung` : "Đã đầy đủ"}
        </span>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2 [&>*]:min-w-0">
        <div className="space-y-4">
          <label className="block">
            <span className={label}>SEO title</span>
            <input value={form[`seo_title_${language}`] || ""} onChange={(event) => onChange(`seo_title_${language}`, event.target.value)} placeholder={form[`title_${language}`] || "Để trống thì dùng tiêu đề bài viết"} className={input} />
            <span className="mt-1 block text-right text-xs text-ink-3">{fields.title.length}/60</span>
          </label>
          <label className="block">
            <span className={label}>Meta description</span>
            <textarea value={form[`seo_description_${language}`] || ""} onChange={(event) => onChange(`seo_description_${language}`, event.target.value)} rows={4} placeholder={form[`excerpt_${language}`] || "Để trống thì dùng mô tả ngắn"} className={input} />
            <span className="mt-1 block text-right text-xs text-ink-3">{fields.description.length}/160</span>
          </label>
        </div>

        <div>
          <div className="inline-flex rounded-xl border border-white/10 bg-cms-2 p-1" role="group" aria-label="Nơi xem trước">
            {TABS.map(([value, name]) => (
              <button key={value} type="button" aria-pressed={tab === value} onClick={() => setTab(value)} className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition ${tab === value ? "bg-cyan-300/[0.12] text-cyan-100" : "text-ink-2 hover:text-ink-1"}`}>{name}</button>
            ))}
          </div>
          {/* Google và Facebook có màu riêng, không đổi theo giao diện CMS. */}
          {tab === "google" ? (
            <div data-testid="google-preview" className="mt-3 rounded-2xl p-5" style={{ background: "#ffffff", fontFamily: "Arial, sans-serif" }}>
              <div className="truncate text-xs" style={{ color: "#4d5156" }}>{url}</div>
              <div className="mt-1 text-xl leading-snug" style={{ color: "#1a0dab" }}>{clip(`${title} | FACS`, 65)}</div>
              <div className="mt-1 text-sm leading-relaxed" style={{ color: "#4d5156" }}>{clip(description, 160)}</div>
            </div>
          ) : (
            <div data-testid="social-preview" className="mt-3 overflow-hidden rounded-2xl" style={{ background: "#f0f2f5", border: "1px solid #dadde1", fontFamily: "Arial, sans-serif" }}>
              {fields.image
                ? <img src={fields.image} alt="" className="aspect-[1.91/1] w-full object-cover" />
                : <div className="flex aspect-[1.91/1] items-center justify-center gap-2 text-sm" style={{ color: "#65676b", background: "#e4e6eb" }}><ImageOff size={18} /> Chưa có ảnh bìa</div>}
              <div className="px-4 py-3">
                <div className="text-xs uppercase" style={{ color: "#65676b" }}>facs.vn</div>
                <div className="mt-1 text-base font-bold leading-snug" style={{ color: "#050505" }}>{clip(title, 90)}</div>
                <div className="mt-1 text-sm" style={{ color: "#65676b" }}>{clip(description, 110)}</div>
              </div>
            </div>
          )}
        </div>
      </div>

      <ul className="mt-6 grid gap-x-6 gap-y-3 border-t border-white/10 pt-5 sm:grid-cols-2">
        {checks.map((item) => (
          <li key={item.id} className="flex items-start gap-2.5 text-sm">
            {item.ok ? <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-emerald-300" aria-label="Đạt" /> : <CircleAlert size={17} className="mt-0.5 shrink-0 text-amber-300" aria-label="Nên bổ sung" />}
            <span><span className="font-semibold text-ink-1">{item.label}</span>{!item.ok && <span className="mt-0.5 block text-xs leading-relaxed text-ink-3">{item.hint}</span>}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
