import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import DOMPurify from "dompurify";
import {
  CheckCircle2,
  Eye,
  Loader2,
  Mail,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  X,
  XCircle,
} from "lucide-react";
import { useSearchParams } from "react-router-dom";
import InsightScheduledWorkflow from "../../components/admin/InsightScheduledWorkflow";
import EmailSendHistory from "../../components/admin/EmailSendHistory";
import RecipientSelector from "../../components/admin/RecipientSelector";
import { loadEmailAudience } from "../../lib/emailAudience";
import { loadAudienceGroups, pickContacts, recipientContacts } from "../../lib/audienceGroups";
import InsightSingleSendDialog from "../../components/admin/InsightSingleSendDialog";
import { emailReviewState, workflowTime } from "../../lib/insightEmailWorkflow";
import InsightPostPicker from "../../components/admin/InsightPostPicker";
import { emailStatusLabels, invokeInsightEmail } from "../../lib/emailNotifications";
import { supabase } from "../../lib/supabaseClient";

const deliveryModeLabels = {
  disabled: "Không gửi email",
  review_after_publish: "Gửi sau khi kiểm duyệt",
  manual_later: "Gửi thủ công sau",
};

function postTitle(post) {
  return post?.title_vi || post?.title_en || "Bài viết chưa có tiêu đề";
}

export default function AdminEmailPage() {
  const [searchParams] = useSearchParams();
  const [connection, setConnection] = useState({ connected: false, loading: true });
  const [audience, setAudience] = useState([]);
  const [groups, setGroups] = useState(null); // null: cơ sở dữ liệu chưa có nhóm
  const [mode, setMode] = useState("all"); // all | group | selected
  const [pickedGroup, setPickedGroup] = useState("");
  const [selectedContactIds, setSelectedContactIds] = useState(() => new Set());
  const [selectedPost, setSelectedPost] = useState(null);
  const [postPickerOpen, setPostPickerOpen] = useState(false);
  const [postRefresh, setPostRefresh] = useState(0);
  const [selectedPostId, setSelectedPostId] = useState(() => searchParams.get("post_id") || "");
  const [schedule, setSchedule] = useState(null);
  const [preview, setPreview] = useState(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [confirmationOpen, setConfirmationOpen] = useState(false);
  const [confirmationText, setConfirmationText] = useState("");
  const [sendRequestId, setSendRequestId] = useState("");
  const [singlePreview, setSinglePreview] = useState(null);
  const [workflowNow, setWorkflowNow] = useState(() => new Date());
  const serverClock = useRef(null);
  const syncWorkflow = useCallback((data) => {
    const serverMs = Date.parse(data?.server_now || "");
    if (Number.isFinite(serverMs)) {
      serverClock.current = { serverMs, monotonicMs: performance.now() };
      setWorkflowNow(new Date(serverMs));
    }
    if (data?.post) setSelectedPost(data.post);
    if (Object.hasOwn(data || {}, "schedule")) setSchedule(data.schedule);
  }, []);
  const [workflowBusy, setWorkflowBusy] = useState("");
  const [loading, setLoading] = useState(true);
  const [testing, setTesting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadConnection = async () => {
    try {
      const data = await invokeInsightEmail("oauth_status");
      setConnection({ ...data, loading: false });
    } catch (connectionError) {
      setConnection({ connected: false, loading: false, error: connectionError.message });
    }
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [contacts, groupRows] = await Promise.all([loadEmailAudience(supabase), loadAudienceGroups(supabase)]);
      setAudience(contacts);
      setGroups(groupRows);
    } catch (issue) { setError(issue.message); }
    setPostRefresh((current) => current + 1);
    setLoading(false);
  };

  const testMailbox = async () => {
    setTesting(true);
    setMessage("");
    setError("");
    try {
      await invokeInsightEmail("test");
      setMessage("Đã gửi email thử từ infor@facs.vn đến tunguyen@facs.vn. Hãy kiểm tra địa chỉ From trong Outlook.");
      await loadData();
    } catch (testError) {
      setError(testError.message);
    } finally {
      setTesting(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    const initialize = async () => {
      const [connectionResult, contactsResult, groupsResult] = await Promise.allSettled([
        invokeInsightEmail("oauth_status"),
        loadEmailAudience(supabase),
        loadAudienceGroups(supabase),
      ]);
      if (cancelled) return;

      if (connectionResult.status === "fulfilled") {
        setConnection({ ...connectionResult.value, loading: false });
      } else {
        setConnection({ connected: false, loading: false, error: connectionResult.reason?.message || "Không thể kiểm tra Microsoft 365." });
      }

      if (contactsResult.status === "fulfilled") {
        setAudience(contactsResult.value || []);
      } else {
        const reason = contactsResult.reason?.message;
        setError(reason || "Không thể tải audience.");
      }
      if (groupsResult.status === "fulfilled") setGroups(groupsResult.value);
      else setError(`Không thể tải nhóm khách: ${groupsResult.reason?.message || "lỗi không rõ"}`);

      setLoading(false);
    };
    initialize();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!selectedPostId) return;
    let cancelled = false;
    const loadSelectedPost = async () => {
      try {
        const data = await invokeInsightEmail("workflow_status", { post_id: selectedPostId });
        if (!cancelled) syncWorkflow(data);
      } catch (postError) {
        if (cancelled) return;
        setSelectedPost(null);
        setPreview(null);
        setError(postError.message || "Không thể tải bài viết. Vui lòng chọn lại.");
      }
    };
    loadSelectedPost();
    return () => { cancelled = true; };
  }, [selectedPostId, postRefresh, syncWorkflow]);

  useEffect(() => {
    if (!["scheduled", "processing"].includes(schedule?.status)) return;
    const timer = window.setInterval(() => setPostRefresh((current) => current + 1), 15000);
    return () => window.clearInterval(timer);
  }, [schedule?.status, selectedPostId]);

  const choosePost = (post) => {
    if (post.id !== selectedPostId) {
      setPreview(null);
      setSchedule(null);
      setConfirmationOpen(false);
      setSinglePreview(null);
      setConfirmationText("");
      setMessage("");
      setError("");
    }
    setSelectedPostId(post.id);
    setSelectedPost(post);
    setPostPickerOpen(false);
  };

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (serverClock.current) setWorkflowNow(new Date(workflowTime(serverClock.current, performance.now())));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const contacts = useMemo(() => recipientContacts(audience), [audience]);
  const subscribedCount = contacts.length;
  const recipients = useMemo(() => pickContacts(contacts, mode, pickedGroup, selectedContactIds), [contacts, mode, pickedGroup, selectedContactIds]);
  const everyone = mode === "all";
  const groupName = groups?.find((group) => group.id === pickedGroup)?.name;
  const recipientText = everyone ? `tất cả ${subscribedCount} khách` : mode === "group" && groupName ? `${recipients.length} khách nhóm ${groupName}` : `${recipients.length} khách đã chọn`;
  const { previewReady, testReady, isPublic: selectedPostIsPublic } = emailReviewState(selectedPost, preview, workflowNow.getTime());
  const sending = selectedPost?.email_notification_status === "processing";
  const closeSinglePreview = useCallback(() => {
    if (workflowBusy !== "single" && workflowBusy !== "selected") setSinglePreview(null);
  }, [workflowBusy]);

  const openAudienceConfirmation = () => {
    setConfirmationText("");
    setSendRequestId(crypto.randomUUID());
    setConfirmationOpen(true);
  };

  const previewSingleContact = async (contact) => {
    if (!selectedPostId || workflowBusy) return;
    setWorkflowBusy("preview-single");
    setError("");
    setMessage("");
    try {
      const data = await invokeInsightEmail("preview_single", { post_id: selectedPostId, audience_id: contact.id });
      setSinglePreview({ ...data, request_id: crypto.randomUUID() });
    } catch (singleError) {
      setError(singleError.message);
    } finally {
      setWorkflowBusy("");
    }
  };

  const previewSelectedContacts = async () => {
    if (!selectedPostId || everyone || !recipients.length || workflowBusy) return;
    setWorkflowBusy("preview-selected"); setError(""); setMessage("");
    try {
      const data = await invokeInsightEmail("preview_selected", { post_id: selectedPostId, audience_ids: recipients.map((contact) => contact.id) });
      setSinglePreview({ ...data, scope: "selected", request_id: crypto.randomUUID() });
    } catch (issue) { setError(issue.message); }
    finally { setWorkflowBusy(""); }
  };

  const sendSingleContact = async () => {
    if (!singlePreview || workflowBusy) return;
    const selected = singlePreview.scope === "selected";
    setWorkflowBusy(selected ? "selected" : "single");
    setError("");
    try {
      const data = await invokeInsightEmail(selected ? "confirm_selected" : "confirm_single", {
        post_id: singlePreview.post_id,
        ...(selected ? { audience_ids: singlePreview.contacts.map((contact) => contact.id), expected_bcc: singlePreview.recipients.bcc } : { audience_id: singlePreview.contact.id }),
        preview_hash: singlePreview.preview_hash, request_id: singlePreview.request_id,
        confirmation_text: selected ? "SEND-SELECTED" : "SEND-SINGLE",
      });
      setMessage(selected
        ? `Microsoft 365 đã tiếp nhận yêu cầu gửi tới ${data.recipients?.bcc_count || 0} khách hàng đã chọn trong Bcc. Chưa xác nhận giao thư đến từng hộp thư.`
        : `Microsoft 365 đã tiếp nhận yêu cầu gửi riêng tới ${singlePreview.contact.email} trong Bcc. Chưa xác nhận thư đã đến hộp thư người nhận.`);
      if (selected) { setSelectedContactIds(new Set()); setPickedGroup(""); }
      setSinglePreview(null);
      await loadData();
    } catch (singleError) {
      setError(singleError.message);
    } finally {
      setWorkflowBusy("");
    }
  };

  const previewSelectedPost = async () => {
    if (!selectedPostId) return;
    setWorkflowBusy("preview");
    setError("");
    setMessage("");
    try {
      const data = await invokeInsightEmail("preview", { post_id: selectedPostId });
      setPreview(data);
      syncWorkflow(data);
      setPreviewOpen(true);
      await loadData();
    } catch (previewError) {
      setError(previewError.message);
    } finally {
      setWorkflowBusy("");
    }
  };

  const testSelectedPost = async () => {
    if (!selectedPostId || !previewReady) return;
    setWorkflowBusy("test");
    setError("");
    setMessage("");
    try {
      const data = await invokeInsightEmail("test", { post_id: selectedPostId });
      syncWorkflow(data);
      setMessage("Đã gửi bản thử đến tunguyen@facs.vn. Audience chưa nhận email.");
      await loadData();
    } catch (testError) {
      setError(testError.message);
    } finally {
      setWorkflowBusy("");
    }
  };

  const confirmAudienceSend = async () => {
    if (!selectedPostId || confirmationText !== "SEND-AUDIENCE") return;
    setWorkflowBusy("confirm");
    setError("");
    setMessage("");
    try {
      const data = await invokeInsightEmail("confirm_send", {
        post_id: selectedPostId,
        confirmation_text: confirmationText,
        request_id: sendRequestId,
      });
      setConfirmationOpen(false);
      setConfirmationText("");
      setPreview(null);
      setMessage(`Microsoft 365 đã tiếp nhận yêu cầu gửi tới ${data.recipients?.bcc_count || 0} địa chỉ Bcc. Chưa xác nhận giao thư đến từng hộp thư.`);
      await loadData();
    } catch (sendError) {
      setError(sendError.message);
    } finally {
      setWorkflowBusy("");
    }
  };

  return (
    <>
      <div>
        <div className="text-xs font-bold uppercase tracking-[0.18em] text-sunset">Email automation</div>
        <h1 className="mt-3 text-3xl font-bold md:text-4xl">Email Insights</h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-ink-2">
          Gửi từ infor@facs.vn; To cố định tunguyen@facs.vn; Cc cố định yendoan@facs.vn và thanhhuynh@facs.vn. Toàn bộ khách hàng chỉ xuất hiện tại Bcc.
        </p>
      </div>

      {(message || error) && (
        <div className={`mt-6 rounded-2xl border px-5 py-4 text-sm ${error ? "border-red-300/20 bg-red-400/8 text-red-200" : "border-emerald-300/20 bg-emerald-300/8 text-emerald-200"}`}>
          {error || message}
        </div>
      )}

      <section className="mt-7 facs-card rounded-[20px] border border-cyan-300/[0.14] bg-cms-1 p-5 md:p-7">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex items-center gap-3">
              <Mail className="text-cyan-300" size={24} />
              <h2 className="text-xl font-semibold">Microsoft 365</h2>
            </div>
            <div className="mt-3 flex items-center gap-2 text-sm">
              {connection.loading ? (
                <><Loader2 size={16} className="animate-spin text-ink-2" /> Đang kiểm tra...</>
              ) : connection.connected ? (
                <><CheckCircle2 size={17} className="text-emerald-300" /> <span className="text-emerald-200">Đã cấu hình gửi từ {connection.mailbox_email}</span></>
              ) : (
                <><XCircle size={17} className="text-amber-300" /> <span className="text-amber-200">Chưa cấu hình Microsoft Graph</span></>
              )}
            </div>
            {connection.error && <div className="mt-2 text-xs text-red-200">{connection.error}</div>}
          </div>
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={loadConnection} className="inline-flex items-center gap-2 rounded-2xl border border-white/10 px-4 py-3 text-sm font-semibold text-ink-2 transition hover:text-white">
              <RefreshCw size={17} /> Kiểm tra lại
            </button>
            <button type="button" disabled={!connection.connected || testing} onClick={testMailbox} className="inline-flex items-center gap-2 rounded-2xl border border-white/10 px-4 py-3 text-sm font-semibold text-ink-2 transition hover:border-cyan-200/30 hover:text-cyan-100 disabled:cursor-not-allowed disabled:opacity-40">
              {testing ? <Loader2 size={17} className="animate-spin" /> : <Send size={17} />} Gửi thử
            </button>
          </div>
        </div>
      </section>

      <section className="mt-6 rounded-[20px] border border-cyan-200/15 bg-cyan-300/[0.035] p-5 md:p-7">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="flex items-center gap-3">
              <ShieldCheck className="text-cyan-300" size={24} />
              <h2 className="text-xl font-semibold">Quy trình gửi bài Insights</h2>
            </div>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-ink-2">
              Audience chỉ nhận email sau đủ ba bước: xem trước nội dung, gửi thử nội bộ và xác nhận gửi cuối cùng.
            </p>
          </div>
          <button type="button" disabled={Boolean(workflowBusy)} onClick={() => setPostPickerOpen(true)} aria-haspopup="dialog"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl border border-cyan-200/25 bg-cms-2 px-5 py-3 text-sm font-semibold text-cyan-100 transition hover:border-cyan-200/60 disabled:opacity-40">
            <Search size={18} /> Tìm và chọn bài viết
          </button>
        </div>

        {selectedPost ? (
          <div className="mt-6">
            <div className="grid gap-3 rounded-2xl border border-white/10 bg-cms-2 p-4 md:grid-cols-2 xl:grid-cols-4">
              <div><div className="text-xs text-ink-3">Bài viết</div><div className="mt-1 truncate font-semibold">{postTitle(selectedPost)}</div></div>
              <div><div className="text-xs text-ink-3">Phương thức</div><div className="mt-1 font-semibold text-cyan-100">{deliveryModeLabels[selectedPost.email_delivery_mode] || "Chưa cấu hình"}</div></div>
              <div><div className="text-xs text-ink-3">Trạng thái email</div><div className="mt-1 font-semibold">{emailStatusLabels[selectedPost.email_notification_status] || "Chưa cấu hình"}</div></div>
              <div><div className="text-xs text-ink-3">Audience Bcc hiện tại</div><div className="mt-1 font-semibold">{subscribedCount} địa chỉ</div></div>
            </div>

            {selectedPost.email_delivery_mode !== "disabled" && !["scheduled", "processing"].includes(schedule?.status) && (
              <div className="mt-4 rounded-2xl border border-white/10 bg-cms-2 p-4">
                <div className="font-semibold">Gửi đến {recipientText}</div>
                {loading ? <p className="mt-3 flex items-center gap-2 text-sm text-ink-3"><Loader2 size={16} className="animate-spin" /> Đang tải danh sách khách…</p> : (
                  <RecipientSelector audience={contacts} groups={groups} mode={mode} onMode={setMode} group={pickedGroup} onGroup={setPickedGroup}
                    selected={selectedContactIds} onSelected={setSelectedContactIds} disabled={Boolean(workflowBusy) || sending}
                    renderAction={(contact) => (
                      <button type="button" onClick={() => previewSingleContact(contact)} disabled={!selectedPostIsPublic || sending || Boolean(workflowBusy)}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-cyan-200/20 text-cyan-200 transition hover:bg-cyan-300/10 disabled:cursor-not-allowed disabled:opacity-30"
                        title={`Gửi riêng bài viết cho ${contact.email}`} aria-label={`Gửi riêng cho ${contact.email}`}><Mail size={16} /></button>
                    )} />
                )}
              </div>
            )}

            {schedule && !["scheduled", "processing"].includes(schedule.status) && selectedPostIsPublic && (
              <div role="status" className="mt-4 rounded-2xl border border-cyan-200/20 p-4 text-sm text-cyan-100">
                Lịch gửi: {{ sent: "Đã chuyển Microsoft 365", failed: "Gửi thất bại", cancelled: "Đã huỷ", invalidated: "Cần xác nhận lại" }[schedule.status]}
                {schedule.error_message && <p className="mt-2 text-amber-100">{schedule.error_message}</p>}
              </div>
            )}
            {selectedPost.email_notification_status === "sent" && (
              <div className="mt-4 rounded-2xl border border-emerald-300/20 bg-emerald-300/8 px-4 py-3 text-sm text-emerald-100">
                Bài viết đã có yêu cầu gửi được Microsoft 365 tiếp nhận. Tú có thể gửi lại toàn bộ Audience theo ba bước bên dưới, gửi theo nhóm, tick chọn từng khách, hoặc bấm biểu tượng email ở từng khách để gửi riêng.
              </div>
            )}
            {selectedPost.email_delivery_mode === "disabled" ? (
              <div className="mt-4 rounded-2xl border border-amber-300/20 bg-amber-300/8 px-4 py-3 text-sm text-amber-100">
                Bài viết đang ở chế độ Không gửi email. Hãy thay đổi phương thức trong màn hình chỉnh sửa bài viết.
              </div>
            ) : ((selectedPost.status === "published" && Date.parse(selectedPost.published_at) > workflowNow.getTime()) || ["scheduled", "processing"].includes(schedule?.status)) ? (
              <InsightScheduledWorkflow key={selectedPost.id} post={selectedPost} schedule={schedule}
                previewReady={previewReady} testReady={testReady} busy={workflowBusy}
                onPreview={previewSelectedPost} onTest={testSelectedPost} onChanged={loadData}
                selectedIds={everyone ? [] : recipients.map((contact) => contact.id)} recipientText={recipientText} noRecipients={loading || !recipients.length || recipients.length > 497} />
            ) : (
              <div className="mt-5 grid gap-4 lg:grid-cols-3">
                <div className={`rounded-2xl border p-4 ${previewReady ? "border-emerald-300/25 bg-emerald-300/8" : "border-white/10 bg-cms-2"}`}>
                  <div className="flex items-center justify-between gap-3"><span className="font-semibold">1. Xem trước email</span>{previewReady && <CheckCircle2 size={18} className="text-emerald-300" />}</div>
                  <p className="mt-2 min-h-10 text-xs leading-relaxed text-ink-3">Kiểm tra tiêu đề, nội dung song ngữ, link bài viết và số lượng người nhận.</p>
                  <button type="button" disabled={Boolean(workflowBusy) || sending} onClick={previewSelectedPost} className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-cyan-200/25 px-4 py-3 text-sm font-semibold text-cyan-100 disabled:opacity-40">
                    {workflowBusy === "preview" ? <Loader2 size={17} className="animate-spin" /> : <Eye size={17} />} Xem trước
                  </button>
                </div>

                <div className={`rounded-2xl border p-4 ${testReady ? "border-emerald-300/25 bg-emerald-300/8" : "border-white/10 bg-cms-2"}`}>
                  <div className="flex items-center justify-between gap-3"><span className="font-semibold">2. Gửi thử nội bộ</span>{testReady && <CheckCircle2 size={18} className="text-emerald-300" />}</div>
                  <p className="mt-2 min-h-10 text-xs leading-relaxed text-ink-3">Chỉ gửi tới tunguyen@facs.vn; không Cc và không gửi khách hàng.</p>
                  <button type="button" disabled={!previewReady || Boolean(workflowBusy) || sending} onClick={testSelectedPost} className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-violet-200/25 px-4 py-3 text-sm font-semibold text-violet-100 disabled:cursor-not-allowed disabled:opacity-35">
                    {workflowBusy === "test" ? <Loader2 size={17} className="animate-spin" /> : <Send size={17} />} Gửi thử
                  </button>
                </div>

                <div className="rounded-2xl border border-white/10 bg-cms-2 p-4">
                  <div className="font-semibold">3. Xác nhận Audience</div>
                  <p className="mt-2 min-h-10 text-xs leading-relaxed text-ink-3">Gửi {recipientText} dưới dạng Bcc, với To/Cc nội bộ cố định.</p>
                  <button type="button" disabled={!testReady || !previewReady || !selectedPostIsPublic || loading || !recipients.length || recipients.length > 497 || Boolean(workflowBusy) || sending} onClick={everyone ? openAudienceConfirmation : previewSelectedContacts} className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-300/[0.12] px-4 py-3 text-sm font-bold text-cyan-100 disabled:cursor-not-allowed disabled:opacity-35">
                    <ShieldCheck size={17} /> {!everyone ? (recipients.length ? `Xác nhận gửi ${recipients.length} khách` : "Chưa chọn người nhận") : selectedPost.email_notification_status === "sent" ? "Xác nhận gửi lại Audience" : "Xác nhận gửi Audience"}
                  </button>
                  {!selectedPostIsPublic && <p className="mt-2 text-xs leading-relaxed text-amber-200">Có thể xem trước và gửi thử ngay; xác nhận Audience chỉ mở sau khi bài viết công khai.</p>}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="mt-6 rounded-2xl border border-white/10 px-5 py-8 text-center text-sm text-ink-3">Chọn một bài viết để bắt đầu quy trình.</div>
        )}
      </section>

      <EmailSendHistory refresh={postRefresh} />

      {postPickerOpen && <InsightPostPicker selectedId={selectedPostId} onSelect={choosePost} onClose={() => setPostPickerOpen(false)} />}

      {previewOpen && preview && (
        <div role="presentation" onClick={() => setPreviewOpen(false)} className="fixed inset-0 z-[130] flex items-center justify-center bg-[#020811]/90 p-4 backdrop-blur-md">
          <section role="dialog" aria-modal="true" aria-label="Xem trước email Insights" onClick={(event) => event.stopPropagation()} className="max-h-[94vh] w-full max-w-5xl overflow-hidden rounded-[20px] border border-cyan-200/20 bg-cms-2 shadow-[0_40px_140px_rgba(0,0,0,0.65)]">
            <div className="flex items-start justify-between gap-4 border-b border-white/10 px-5 py-4 md:px-7">
              <div className="min-w-0">
                <div className="text-xs font-bold uppercase tracking-[0.18em] text-sunset">Bản xem trước email</div>
                <div className="mt-2 break-words font-semibold text-white">{preview.subject}</div>
                <div className="mt-2 text-xs leading-relaxed text-ink-3">
                  From {preview.recipients?.sender} · To {preview.recipients?.to?.join(", ")} · Cc {preview.recipients?.cc?.join(", ")} · Bcc {preview.recipients?.bcc_count || 0}
                </div>
              </div>
              <button type="button" onClick={() => setPreviewOpen(false)} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 text-ink-2 transition hover:text-white" aria-label="Đóng xem trước"><X size={19} /></button>
            </div>
            <iframe title="Nội dung email Insights" sandbox="allow-popups allow-popups-to-escape-sandbox" referrerPolicy="no-referrer"
              srcDoc={DOMPurify.sanitize(preview.body_html || "", { WHOLE_DOCUMENT: true, ADD_ATTR: ["target"] })}
              className="block h-[calc(90dvh-150px)] min-h-64 w-full border-0 bg-[#eef1f4]" />
          </section>
        </div>
      )}

      {singlePreview && <InsightSingleSendDialog preview={singlePreview} busy={workflowBusy === "single" || workflowBusy === "selected"}
        error={error} onClose={closeSinglePreview} onSend={sendSingleContact} />}

      {confirmationOpen && selectedPost && (
        <div role="presentation" onClick={() => { if (workflowBusy !== "confirm") setConfirmationOpen(false); }} className="fixed inset-0 z-[140] flex items-center justify-center bg-[#020811]/90 p-4 backdrop-blur-md">
          <section role="dialog" aria-modal="true" aria-label="Xác nhận gửi Audience" onClick={(event) => event.stopPropagation()} className="w-full max-w-xl rounded-[20px] border border-red-200/20 bg-cms-2 p-6 shadow-[0_40px_140px_rgba(0,0,0,0.65)] md:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-xs font-bold uppercase tracking-[0.18em] text-red-300">Xác nhận cuối cùng</div>
                <h2 className="mt-2 text-2xl font-bold">{selectedPost.email_notification_status === "sent" ? "Gửi lại bài viết đến Audience?" : "Gửi email đến Audience?"}</h2>
              </div>
              <button type="button" onClick={() => { if (workflowBusy !== "confirm") setConfirmationOpen(false); }} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 text-ink-2" aria-label="Đóng"><X size={19} /></button>
            </div>
            <div className="mt-5 rounded-2xl border border-white/10 bg-cms-2 p-4 text-sm leading-relaxed text-ink-2">
              <div className="font-semibold text-white">{postTitle(selectedPost)}</div>
              <div className="mt-2">From: infor@facs.vn</div>
              <div>To: tunguyen@facs.vn</div>
              <div>Cc: yendoan@facs.vn, thanhhuynh@facs.vn</div>
              <div className="mt-2 font-semibold text-amber-100">Bcc: {subscribedCount} khách hàng subscribed</div>
            </div>
            {error && <p role="alert" className="mt-4 text-sm text-red-200">{error}</p>}
            <label className="mt-5 block">
              <span className="mb-2 block text-sm text-ink-2">Nhập <strong className="text-white">SEND-AUDIENCE</strong> để xác nhận:</span>
              <input autoFocus value={confirmationText} onChange={(event) => setConfirmationText(event.target.value)} className="w-full rounded-2xl border border-white/10 bg-cms-2 px-4 py-3 font-mono text-white outline-none focus:border-red-300/40" />
            </label>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <button type="button" onClick={() => { if (workflowBusy !== "confirm") setConfirmationOpen(false); }} className="rounded-2xl border border-white/10 px-4 py-3 font-semibold text-ink-2">Hủy</button>
              <button type="button" disabled={confirmationText !== "SEND-AUDIENCE" || workflowBusy === "confirm"} onClick={confirmAudienceSend} className="inline-flex items-center justify-center gap-2 rounded-2xl bg-red-300 px-4 py-3 font-bold text-[#210707] disabled:cursor-not-allowed disabled:opacity-35">
                {workflowBusy === "confirm" ? <Loader2 size={17} className="animate-spin" /> : <Send size={17} />} Gửi Audience
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
