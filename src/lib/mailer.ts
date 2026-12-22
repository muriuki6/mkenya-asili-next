/**
 * Outgoing email.
 *
 * One provider, over plain HTTPS so no package is needed: Resend
 * (https://resend.com). It is "configured" only when both RESEND_API_KEY and
 * MAIL_FROM are set. When it is not configured nothing is sent and the caller is
 * told so, rather than pretending an email left.
 *
 *   RESEND_API_KEY  the API key from the Resend dashboard
 *   MAIL_FROM       e.g. Mkenya Asili <hello@your-domain.com> (the domain must be verified in Resend)
 *   MAIL_REPLY_TO   optional
 */
export type MailInput = { to: string; subject: string; text: string; html: string };
export type MailResult =
  | { ok: true }
  | { ok: false; reason: "not-configured" | "failed"; detail?: string };

type EnvLike = Record<string, string | undefined>;

export function mailConfigured(env: EnvLike = process.env): boolean {
  return Boolean(env.RESEND_API_KEY?.trim() && env.MAIL_FROM?.trim());
}

export async function sendMail(input: MailInput, env: EnvLike = process.env, fetchImpl: typeof fetch = fetch): Promise<MailResult> {
  if (!mailConfigured(env)) return { ok: false, reason: "not-configured" };
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 10_000);
  try {
    const res = await fetchImpl("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${env.RESEND_API_KEY!.trim()}`, "content-type": "application/json" },
      body: JSON.stringify({
        from: env.MAIL_FROM!.trim(),
        to: [input.to],
        subject: input.subject,
        text: input.text,
        html: input.html,
        ...(env.MAIL_REPLY_TO?.trim() ? { reply_to: env.MAIL_REPLY_TO.trim() } : {})
      }),
      signal: ctrl.signal,
      cache: "no-store"
    });
    if (!res.ok) {
      const body = (await res.text().catch(() => "")).slice(0, 300);
      console.error(`[mail] Resend refused the message (${res.status}): ${body}`);
      return { ok: false, reason: "failed", detail: `${res.status}` };
    }
    return { ok: true };
  } catch (err) {
    console.error("[mail] could not reach Resend:", err instanceof Error ? err.message : err);
    return { ok: false, reason: "failed", detail: "network" };
  } finally {
    clearTimeout(timer);
  }
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function frame(title: string, bodyHtml: string): string {
  return `<!doctype html><html><body style="margin:0;background:#ffffff;font-family:Arial,Helvetica,sans-serif;color:#1d1b1a">
<div style="max-width:520px;margin:0 auto;padding:32px 24px">
<p style="margin:0 0 24px;font-size:13px;letter-spacing:.18em;text-transform:uppercase;color:#8f1725;font-weight:bold">Mkenya Asili</p>
<h1 style="margin:0 0 16px;font-size:24px;line-height:1.2">${esc(title)}</h1>
${bodyHtml}
<p style="margin:32px 0 0;font-size:12px;color:#6b6560">You received this because of activity on your Mkenya Asili account.</p>
</div></body></html>`;
}

export function resetPasswordEmail(input: { name: string; url: string; minutes: number }) {
  const first = input.name.split(/\s+/)[0] || "there";
  return {
    subject: "Reset your Mkenya Asili password",
    text:
      `Hello ${first},\n\nSomeone asked to reset the password for your Mkenya Asili account. ` +
      `Use this link within ${input.minutes} minutes:\n\n${input.url}\n\n` +
      `If it wasn't you, ignore this email: your password stays as it is.\n`,
    html: frame(
      "Reset your password",
      `<p style="margin:0 0 16px;font-size:15px;line-height:1.6">Hello ${esc(first)}, someone asked to reset the password for your account. The link works for ${input.minutes} minutes and once only.</p>
<p style="margin:24px 0"><a href="${esc(input.url)}" style="background:#b92736;color:#ffffff;text-decoration:none;font-weight:bold;padding:14px 26px;border-radius:999px;display:inline-block">Choose a new password</a></p>
<p style="margin:0 0 8px;font-size:13px;line-height:1.5;color:#6b6560">If the button doesn&rsquo;t work, paste this address into your browser:<br><span style="word-break:break-all">${esc(input.url)}</span></p>
<p style="margin:16px 0 0;font-size:13px;line-height:1.5;color:#6b6560">If it wasn&rsquo;t you, ignore this email. Your password stays as it is.</p>`
    )
  };
}

export function passwordChangedEmail(input: { name: string }) {
  const first = input.name.split(/\s+/)[0] || "there";
  return {
    subject: "Your Mkenya Asili password was changed",
    text: `Hello ${first},\n\nThe password for your Mkenya Asili account was just changed, and you were signed out everywhere else. If this was you, nothing more to do. If not, reset your password straight away and contact us.\n`,
    html: frame(
      "Your password was changed",
      `<p style="margin:0 0 16px;font-size:15px;line-height:1.6">Hello ${esc(first)}, the password for your account was just changed and you were signed out of your other devices.</p>
<p style="margin:0;font-size:13px;line-height:1.5;color:#6b6560">If this was you, there is nothing more to do. If it wasn&rsquo;t, reset your password straight away and contact us.</p>`
    )
  };
}
