import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CheckCircle2, Loader2, MailX, XCircle } from "lucide-react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import PageTransition from "../components/PageTransition";
import SiteBackdrop from "../components/site/SiteBackdrop";
import { supabase } from "../lib/supabaseClient";

// Trang từ chối nhận email giới thiệu (link ở chân email Outreach). Song ngữ, không cần đăng nhập.
// Hai bước (xem → bấm xác nhận) để trình quét link của hộp thư không tự hủy nhận thay khách.

async function call(action, l, t) {
  if (!supabase) throw new Error("Hệ thống chưa sẵn sàng. / Service unavailable.");
  const { data, error } = await supabase.functions.invoke("outreach-email", { body: { action, l, t } });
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

export default function UnsubscribePage() {
  const [params] = useSearchParams();
  const l = params.get("l") || "";
  const t = params.get("t") || "";
  const [state, setState] = useState({ phase: "loading" });

  useEffect(() => {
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
  }, [l, t]);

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
