// Kiểm thử link từ chối nhận trong email gửi khách:  npm run qa:unsubscribe
import assert from "node:assert/strict";
import test from "node:test";
import { registerHooks } from "node:module";
import { buildInsightEmail } from "../supabase/functions/_shared/email-template.ts";
import { buildLegalCalendarEmail } from "../supabase/functions/_shared/legal-calendar-email.ts";
import { unsubscribePageUrl } from "../supabase/functions/_shared/unsubscribe.ts";

const site = "https://facs.vn/";
const LINK = 'href="https://facs.vn/unsubscribe"';

test("email Insights và lịch pháp lý đều có link từ chối nhận, tiếng Việt và tiếng Anh", () => {
  const insight = buildInsightEmail({ id: "1", slug: "a", title_vi: "A", excerpt_vi: "B" }, site);
  const legal = buildLegalCalendarEmail("2026-12", [{ id: "1", event_date: "2026-12-21", title_vi: "A" }], site);
  for (const { html } of [insight, legal]) assert.equal(html.split(LINK).length - 1, 2);
  assert.match(insight.plainText, /https:\/\/facs\.vn\/unsubscribe/);
  assert.equal(unsubscribePageUrl("https://facs.vn"), "https://facs.vn/unsubscribe");
});

// Chạy đúng mã của edge function với cơ sở dữ liệu và Microsoft 365 giả lập.
const audience = new Map([["khach@example.com", "subscribed"]]);
const mails = [];
let attempts = 0;
globalThis.__createClient = () => ({
  rpc: async (_name, args) => ({ data: (attempts += 1) <= args.p_limit, error: null }),
  from: () => {
    const filters = {};
    const query = {
      update: () => query,
      eq: (key, value) => { filters[key] = value; return query; },
      select: async () => {
        if (audience.get(filters.email) !== filters.status) return { data: [], error: null };
        audience.set(filters.email, "unsubscribed");
        return { data: [{ id: "1" }], error: null };
      },
    };
    return query;
  },
});
registerHooks({
  resolve: (specifier, context, next) => specifier.startsWith("npm:@supabase/supabase-js")
    ? { url: "data:text/javascript,export const createClient=(...a)=>globalThis.__createClient(...a)", shortCircuit: true }
    : next(specifier, context),
});
let handler;
const background = [];
globalThis.Deno = { env: { get: (name) => ({ SUPABASE_SERVICE_ROLE_KEY: "x".repeat(30), SUPABASE_URL: "http://db" })[name] ?? "test" }, serve: (fn) => { handler = fn; } };
globalThis.EdgeRuntime = { waitUntil: (promise) => background.push(promise) };
globalThis.fetch = async (url, init) => {
  if (String(url).includes("sendMail")) { mails.push(JSON.parse(init.body)); return new Response(null, { status: 202 }); }
  return Response.json({ access_token: "token" });
};
await import("../supabase/functions/email-unsubscribe/index.ts");
const post = async (body) => {
  const response = await handler(new Request("http://x", { method: "POST", body: JSON.stringify(body) }));
  await Promise.all(background);
  return { status: response.status, body: await response.json() };
};

test("ngừng nhận: đúng một khách, trả lời giống nhau cho email lạ, chặn bot và gửi dồn dập", async () => {
  const known = await post({ email: " Khach@Example.com " });
  assert.deepEqual(known, { status: 200, body: { ok: true } });
  assert.equal(audience.get("khach@example.com"), "unsubscribed");
  assert.equal(mails.length, 1);
  assert.deepEqual(mails[0].message.toRecipients.map((to) => to.emailAddress.address), ["khach@example.com"]);

  assert.deepEqual(await post({ email: "la@example.com" }), known, "không để lộ ai có trong danh sách");
  await post({ email: "khach@example.com" });
  assert.equal(mails.length, 1, "bấm lại không gửi thêm thư");

  assert.equal((await post({ email: "khong-hop-le" })).status, 400);
  const before = attempts;
  assert.equal((await post({ email: "a@example.com", website: "bot" })).status, 200);
  assert.equal(attempts, before);
  while (attempts < 10) await post({ email: "la@example.com" });
  assert.equal((await post({ email: "la@example.com" })).status, 429);
});
