import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Eye, Loader2, MailCheck, RefreshCw, Send, XCircle } from "lucide-react";
import { Link } from "react-router-dom";
import EmailTemplateDialog from "../../components/admin/EmailTemplateDialog";
import { useConfirm } from "../../components/admin/ui/confirmContext";
import { badge, btnSecondary, card } from "../../components/admin/ui/styles";
import { emailTemplateGroups, emailTemplates } from "../../lib/cmsEmailTemplates";
import { invokeFormEmailAdmin } from "../../lib/formSubmissions";

async function fetchStatus() {
  const [status, templates] = await Promise.allSettled([invokeFormEmailAdmin("oauth_status"), invokeFormEmailAdmin("get_templates")]);
  return {
    connection: status.status === "fulfilled" ? { ...status.value, loading: false } : { loading: false, connected: false },
    saved: templates.status === "fulfilled" ? templates.value.templates || [] : [],
    error: [
      status.status === "rejected" && `Microsoft 365: ${status.reason.message}`,
      templates.status === "rejected" && `Mẫu email: ${templates.reason.message}`,
    ].filter(Boolean).join(" · "),
  };
}

export default function AdminFormEmailPage() {
  const askConfirm = useConfirm();
  const [connection, setConnection] = useState({ loading: true, connected: false });
  const [saved, setSaved] = useState([]); // các mẫu máy chủ cho phép sửa
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [openKey, setOpenKey] = useState("");
  const [dialogError, setDialogError] = useState("");

  const apply = useCallback((result) => {
    setConnection(result.connection);
    setSaved(result.saved);
    setError(result.error);
  }, []);

  useEffect(() => {
    let active = true;
    fetchStatus().then((result) => active && apply(result));
    return () => { active = false; };
  }, [apply]);

  const reload = async () => {
    setBusy("reload");
    setMessage("");
    apply(await fetchStatus());
    setBusy("");
  };

  const entry = emailTemplates.find((item) => item.key === openKey);
  const serverTemplate = (key) => saved.find((item) => item.template_key === key);
  const templateOf = (item) => (item.defaults ? serverTemplate(item.key) || { ...item.defaults, is_custom: false } : null);

  const close = useCallback(() => { setOpenKey(""); setDialogError(""); }, []);
  const store = (template) => setSaved((items) => items.map((item) => (item.template_key === template.template_key ? template : item)));

  const run = async (name, action, onDone) => {
    setBusy(name);
    setMessage("");
    setDialogError("");
    try {
      onDone(await action());
    } catch (actionError) {
      if (openKey) setDialogError(actionError.message);
      else setError(actionError.message);
    } finally {
      setBusy("");
    }
  };

  const save = (draft) => run("save", () => invokeFormEmailAdmin("save_template", draft), ({ template }) => {
    store(template);
    close();
    setMessage(`Đã lưu mẫu “${entry.name}”. Các email gửi từ bây giờ sẽ dùng nội dung mới.`);
  });

  const reset = async () => {
    if (!(await askConfirm(`Khôi phục nội dung mặc định cho mẫu “${entry.name}”?`))) return;
    await run("reset", () => invokeFormEmailAdmin("reset_template", { template_key: entry.key }), ({ template }) => {
      store(template);
      close();
      setMessage(`Đã khôi phục mẫu mặc định “${entry.name}”.`);
    });
  };

  const sendTest = (item) => {
    setError("");
    return run(`test-${item.key}`, () => invokeFormEmailAdmin("test", { sender_email: item.sender }), () => setMessage(`Đã gửi bản thử “${item.name}” từ ${item.sender} đến tunguyen@facs.vn.`));
  };

  return (
    <>
      <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <div className="text-xs font-bold uppercase tracking-[0.18em] text-sunset">Automation &amp; Data</div>
          <h1 className="mt-3 text-3xl font-bold md:text-4xl">Mẫu email</h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-ink-2">Tất cả email gửi từ CMS nằm ở đây. Xem trước đúng như người nhận thấy và chỉnh lời văn khi cần.</p>
        </div>
        <button type="button" onClick={reload} disabled={busy === "reload"} className={`${btnSecondary} self-start xl:self-auto`}><RefreshCw size={16} className={busy === "reload" ? "animate-spin" : ""} /> Kiểm tra lại</button>
      </div>

      {(message || error) && <div role={error ? "alert" : "status"} className={`mt-6 rounded-2xl border px-5 py-4 text-sm ${error ? "border-red-300/20 bg-red-400/8 text-red-200" : "border-emerald-300/20 bg-emerald-300/8 text-emerald-200"}`}>{error || message}</div>}

      <section className={`${card} mt-7 flex flex-wrap items-center gap-x-4 gap-y-2`}>
        <MailCheck size={20} className="text-cyan-300" /><h2 className="font-semibold">Microsoft 365</h2>
        <span className="flex items-center gap-2 text-sm">
          {connection.loading ? <><Loader2 size={16} className="animate-spin" /> Đang kiểm tra...</>
            : connection.connected ? <><CheckCircle2 size={17} className="text-emerald-300" /><span className="text-emerald-200">Đã kết nối, sẵn sàng gửi email</span></>
              : <><XCircle size={17} className="text-amber-300" /><span className="text-amber-200">Chưa kết nối được Microsoft 365</span></>}
        </span>
      </section>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
        {emailTemplateGroups.map((group) => (
          <section key={group.name} className={card}>
            <h2 className="text-xl font-semibold">{group.name}</h2>
            <ul className="mt-4 divide-y divide-white/[0.06]">
              {group.templates.map((item) => {
                const template = templateOf(item);
                return (
                  <li key={item.key} className="py-5 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-ink-1">{item.name}</h3>
                      {template?.is_custom && <span className={`${badge} bg-violet-300/10 text-violet-200`}>Đã tuỳ chỉnh</span>}
                      {!item.defaults && <span className={`${badge} bg-white/[0.06] text-ink-3`}>Chỉ xem</span>}
                    </div>
                    <p className="mt-1 text-sm text-cyan-200">{item.sender} <span className="text-ink-3">gửi {item.receiver.charAt(0).toLowerCase() + item.receiver.slice(1)}</span></p>
                    <p className="mt-2 text-sm leading-relaxed text-ink-3">{item.description}</p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <button type="button" disabled={connection.loading} onClick={() => setOpenKey(item.key)} className={btnSecondary}><Eye size={16} /> {item.defaults ? "Xem và chỉnh" : "Xem trước"}</button>
                      {item.testable && <button type="button" disabled={!connection.connected || Boolean(busy)} onClick={() => sendTest(item)} className={btnSecondary}>{busy === `test-${item.key}` ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />} Gửi thử</button>}
                      {item.testLink && <Link to={item.testLink.to} className={btnSecondary}><Send size={16} /> {item.testLink.label}</Link>}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>

      {entry && <EmailTemplateDialog key={entry.key} entry={entry} template={templateOf(entry)} canSave={Boolean(serverTemplate(entry.key))} busy={busy} error={dialogError} onSave={save} onReset={reset} onClose={close} />}
    </>
  );
}
