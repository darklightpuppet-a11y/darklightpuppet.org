// Cloudflare Pages Function: POST /api/subscribe
// Sends a Brevo double-opt-in email. The contact only joins list 4 (Stryder Readers)
// after clicking the link in that email. The Brevo key lives in the Pages secret
// BREVO_API_KEY and never reaches the browser.
const LIST_ID = 4;          // Stryder Readers (brevo_state.json)
const DOI_TEMPLATE_ID = 1;  // "DOI - Confirm subscription"
const CONFIRMED_URL = "https://darklightpuppet.org/?subscribed=1";
const EMAIL_RE = /^[^\s@"<>]{1,64}@[^\s@"<>]{1,190}\.[a-z]{2,24}$/i;

export async function onRequestPost({ request, env }) {
  const ct = request.headers.get("content-type") || "";
  const wantsJson = ct.includes("application/json");
  let data = {};
  try {
    data = wantsJson ? await request.json() : Object.fromEntries(await request.formData());
  } catch (_) { /* empty body falls through to validation */ }

  const reply = (ok, code, status) =>
    wantsJson
      ? Response.json({ ok, code }, { status })
      : Response.redirect(new URL(`/?signup=${ok ? "check" : "error"}#signup`, request.url).toString(), 303);

  // Honeypot: bots fill the hidden "website" field. Pretend success, do nothing.
  if (data.website) return reply(true, "check", 200);
  // Humans take more than ~1.5s between page load and submit.
  const t = Number(data.t || 0);
  if (t && Date.now() - t < 1500) return reply(true, "check", 200);

  const email = String(data.email || "").trim().toLowerCase();
  if (!EMAIL_RE.test(email)) return reply(false, "bad_email", 400);
  if (!env.BREVO_API_KEY) return reply(false, "not_configured", 500);

  const body = { email, includeListIds: [LIST_ID], templateId: DOI_TEMPLATE_ID, redirectionUrl: CONFIRMED_URL };
  const first = String(data.firstname || "").replace(/[<>"]/g, "").trim().slice(0, 60);
  if (first) body.attributes = { FIRSTNAME: first };

  const r = await fetch("https://api.brevo.com/v3/contacts/doubleOptinConfirmation", {
    method: "POST",
    headers: { "api-key": env.BREVO_API_KEY, "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify(body),
  });
  if (r.ok) return reply(true, "check", 200);
  console.log("brevo doi failed", r.status, (await r.text()).slice(0, 200));
  return reply(false, "upstream", 502);
}

export async function onRequestGet() {
  return new Response("POST only", { status: 405, headers: { allow: "POST" } });
}
