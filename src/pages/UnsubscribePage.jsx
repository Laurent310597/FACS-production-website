import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CheckCircle2, Loader2, MailX, XCircle } from "lucide-react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import PageTransition from "../components/PageTransition";
import SiteBackdrop from "../components/site/SiteBackdrop";
import { supabase } from "../lib/supabaseClient";

// Trang từ chối nhận email. Song ngữ, không cần đăng nhập.
// - Link riêng từng doanh nghiệp (?l=…&t=…, email giới thiệu dịch vụ): hai bước xem → bấm xác nhận,
//   để trình quét link của hộp thư không tự hủy nhận thay khách.
// - Link chung ở chân email Insights và lịch pháp lý: khách nhập email của mình.

async function callFunction(name, body) {
  if (!supabase) throw new Error("Hệ thống chưa sẵn sàng. / Service unavailable.");
  const { data, error } = await supabase.functions.invoke(name, { body });
  if (error) {
    let message = "Không xử lý được yêu cầu. / Request failed.";
    try {
      const details = await error.context?.json?.();
      if (details?.error) message = details.error;
    } catch {
      // Giữ thông báo chung.
    }
    throw new Error(message);
  }
  if (data?.error) throw new Error(data.error);
  return data;
}

const call = (action, l, t) => callFunction("outreach-email", { action, l, t });

function EmailForm() {
  const [phase, setPhase] = useState("form");
  const [error, setError] = useState("");
  const [email, setEmail] = useState("");

  const submit = async (event) => {
    event.preventDefault();
    setPhase("working");
    setError("");
    try {
      await callFunction("email-unsubscribe", { email, website: new FormData(event.currentTarget).get("website") });
      setPhase("done");
    } catch (submitError) {
      setError(submitError.message);
      setPhase("form");
    }
  };

  if (phase === "done") {
    return (
      <div role="status">
        <CheckCircle2 size={44} className="mx-auto text-emerald-300" />
        <h1 className="mt-5 text-2xl font-bold">Đã ghi nhận yêu cầu</h1>
        <p className="mt-1 text-sm text-slate-400">Your request has been recorded</p>
        <p className="mt-5 leading-7 text-slate-300">
          Nếu <span className="break-all text-cyan-100">{email}</span> có trong danh sách, FACS sẽ không gửi thêm email Insights và lịch pháp lý tới địa chỉ này.<br />
          <span className="text-sm text-slate-400">If this address is on our mailing list, it will no longer receive FACS Insights and legal calendar emails.</span>
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit}>
      <MailX size={44} className="mx-auto text-cyan-300" />
      <h1 className="mt-5 text-2xl font-bold">Từ chối nhận email từ FACS</h1>
      <p className="mt-1 text-sm text-slate-400">Unsubscribe from FACS emails</p>
      <p className="mt-5 text-sm leading-6 text-slate-300">
        Nhập địa chỉ email đang nhận thư Insights và lịch pháp lý của FACS.<br />
        <span className="text-slate-400">Enter the address that receives FACS Insights and legal calendar emails.</span>
      </p>
      <label className="mt-6 block text-left">
        <span className="mb-2 block text-sm font-semibold text-slate-300">Email</span>
        <input type="email" required maxLength={254} autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@company.com" className="h-12 w-full rounded-xl border border-white/15 bg-white/[0.06] px-4 text-white outline-none transition focus:border-cyan-300/60" />
      </label>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute left-[-9999px] h-0 w-0 opacity-0" />
      {error && <p role="alert" className="mt-4 text-sm text-rose-300">{error}</p>}
      <button type="submit" disabled={phase === "working"} className="mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-cyan-300 px-6 text-sm font-semibold text-[#06121f] transition hover:bg-cyan-200 disabled:opacity-60">
        {phase === "working" && <Loader2 size={16} className="animate-spin" />} Ngừng nhận email / Unsubscribe
      </button>
    </form>
  );
}

export default function UnsubscribePage() {
  const [params] = useSearchParams();
  const l = params.get("l") || "";
  const t = params.get("t") || "";
  const generic = !l && !t;
  const [state, setState] = useState({ phase: generic ? "email" : "loading" });

  useEffect(() => {
    if (generic) return undefined;
    let alive = true;
    if (!l || !t) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setState({ phase: "error", message: "Link không đầy đủ. / Incomplete link." });
      return undefined;
    }
    call("unsubscribe_info", l, t)
      .then((info) => alive && setState({ phase: info.unsubscribed ? "done" : "confirm", info }))
      .catch((error) => alive && setState({ phase: "error", message: error.message }));
    return () => {
      alive = false;
    };
  }, [generic, l, t]);

  const confirm = async () => {
    setState((s) => ({ ...s, phase: "working" }));
    try {
      const info = await call("unsubscribe", l, t);
      setState({ phase: "done", info });
    } catch (error) {
      setState({ phase: "error", message: error.message });
    }
  };

  const { phase, info, message } = state;

  return (
    <PageTransition>
      <Navbar />
      <main className="relative min-h-[70vh] overflow-hidden bg-[linear-gradient(135deg,#0d1726_0%,#101b2f_52%,#132238_100%)] text-white">
        <section className="relative py-28"><SiteBackdrop />
          <div className="container relative z-10 mx-auto px-6">
            <div className="mx-auto max-w-xl rounded-3xl border border-cyan-200/12 bg-white/[0.04] p-8 text-center shadow-[0_22px_80px_rgba(0,0,0,0.22)] backdrop-blur-xl">
              {(phase === "loading" || phase === "working") && <Loader2 size={40} className="mx-auto animate-spin text-cyan-300" />}
              {phase === "email" && <EmailForm />}
              {phase === "confirm" && (
                <>
                  <MailX size={44} className="mx-auto text-cyan-300" />
                  <h1 className="mt-5 text-2xl font-bold">Từ chối nhận email từ FACS</h1>
                  <p className="mt-1 text-sm text-slate-400">Unsubscribe from FACS emails</p>
                  <p className="mt-5 leading-7 text-slate-300">
                    {info.company_name}<br /><span className="text-cyan-100">{info.email}</span>
                  </p>
                  <p className="mt-4 text-sm leading-6 text-slate-400">FACS sẽ không gửi thêm email giới thiệu dịch vụ tới địa chỉ này.<br />FACS will no longer send promotional emails to this address.</p>
                  <button type="button" onClick={confirm} className="mt-7 inline-flex h-11 items-center justify-center rounded-xl bg-cyan-300 px-6 text-sm font-semibold text-[#06121f] transition hover:bg-cyan-200">
                    Xác nhận từ chối nhận / Confirm unsubscribe
                  </button>
                </>
              )}
              {phase === "done" && (
                <>
                  <CheckCircle2 size={44} className="mx-auto text-emerald-300" />
                  <h1 className="mt-5 text-2xl font-bold">Đã ghi nhận yêu cầu</h1>
                  <p className="mt-1 text-sm text-slate-400">Your request has been recorded</p>
                  <p className="mt-5 leading-7 text-slate-300">
                    {info?.email} sẽ không nhận thêm email giới thiệu từ FACS. Một email xác nhận đã được gửi tới địa chỉ này.<br />
                    <span className="text-sm text-slate-400">{info?.email} will not receive further promotional emails from FACS. A confirmation has been sent.</span>
                  </p>
                </>
              )}
              {phase === "error" && (
                <>
                  <XCircle size={44} className="mx-auto text-rose-300" />
                  <h1 className="mt-5 text-2xl font-bold">Không xử lý được</h1>
                  <p className="mt-4 text-slate-300">{message}</p>
                  <p className="mt-4 text-sm text-slate-400">Anh/Chị có thể trả lời trực tiếp email đã nhận với nội dung “Từ chối”. / You can also reply “Unsubscribe” to the email you received.</p>
                </>
              )}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </PageTransition>
  );
}
