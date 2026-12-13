/**
 * Shared transactional email helpers (Resend by default, or Sequenzy).
 *
 * Required environment variables (set in the Convex dashboard):
 * - EMAIL_PROVIDER (optional): `resend` (default) or `sequenzy`.
 * - RESEND_API_KEY: Resend API key (when using Resend).
 * - SEQUENZY_API_KEY: Sequenzy API key (when using Sequenzy).
 * - SEQUENZY_API_URL (optional): Override Sequenzy transactional endpoint.
 * - EMAIL_FROM: Sender, e.g. `My App <no-reply@yourdomain.com>`.
 *   Falls back to RESET_EMAIL_FROM for backwards compatibility.
 * - EMAIL_REPLY_TO (optional): Reply-to address.
 */
import { sendViaSequenzy } from './sequenzy';

interface SendEmailArgs {
	to: string;
	subject: string;
	html: string;
}

function shouldUseSequenzy(): boolean {
	const provider = process.env.EMAIL_PROVIDER?.toLowerCase();
	if (provider === 'sequenzy') return true;
	if (provider === 'resend') return false;
	return Boolean(process.env.SEQUENZY_API_KEY && !process.env.RESEND_API_KEY);
}

/**
 * Send an email via Resend (default) or Sequenzy. Throws on failure so callers
 * (password reset, email change, invitations) surface delivery problems instead
 * of silently reporting success.
 */
export async function sendEmail({ to, subject, html }: SendEmailArgs): Promise<void> {
	const from = process.env.EMAIL_FROM || process.env.RESET_EMAIL_FROM;
	const replyTo = process.env.EMAIL_REPLY_TO || process.env.RESET_EMAIL_REPLY_TO;
	if (!from) {
		throw new Error(`EMAIL_FROM or RESET_EMAIL_FROM not set. Unable to send "${subject}" email.`);
	}

	if (shouldUseSequenzy()) {
		const sequenzyApiKey = process.env.SEQUENZY_API_KEY;
		if (!sequenzyApiKey) {
			throw new Error(`SEQUENZY_API_KEY not set. Unable to send "${subject}" email.`);
		}
		await sendViaSequenzy(
			{
				from,
				to,
				subject,
				html,
				...(replyTo ? { replyTo } : {})
			},
			{
				apiKey: sequenzyApiKey,
				apiUrl: process.env.SEQUENZY_API_URL
			}
		);
		return;
	}

	const resendApiKey = process.env.RESEND_API_KEY;
	if (!resendApiKey) {
		throw new Error(`RESEND_API_KEY not set. Unable to send "${subject}" email.`);
	}
	const res = await fetch('https://api.resend.com/emails', {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json',
			Authorization: `Bearer ${resendApiKey}`
		},
		body: JSON.stringify({
			from,
			to,
			subject,
			...(replyTo ? { reply_to: replyTo } : {}),
			html
		})
	});
	if (!res.ok) {
		console.error(`Resend API error sending "${subject}" email:`, res.status);
		throw new Error(`Failed to send "${subject}" email (${res.status})`);
	}
}

interface ActionEmailArgs {
	greeting: string;
	bodyLines: string[];
	ctaLabel: string;
	ctaUrl: string;
	footerLine: string;
}

/**
 * Simple shared HTML template for emails with a single call-to-action button.
 *
 * `greeting`, `bodyLines`, and `footerLine` are inserted as raw HTML so callers
 * can include intentional markup (e.g. `<strong>`); callers MUST therefore wrap
 * any user-controlled value in `escapeHtml` first. `ctaUrl` is interpolated into
 * `href` attributes unescaped, so it must be a trusted, server-generated URL —
 * never a raw user-supplied string.
 */
export function actionEmailHtml({
	greeting,
	bodyLines,
	ctaLabel,
	ctaUrl,
	footerLine
}: ActionEmailArgs): string {
	const body = bodyLines.map((line) => `<p>${line}</p>`).join('\n');
	return `<p>${greeting}</p>
${body}
<p><a href="${ctaUrl}" style="display:inline-block;padding:10px 16px;background:#111827;color:#fff;border-radius:6px;text-decoration:none">${ctaLabel}</a></p>
<p>If the button doesn't work, copy and paste this URL into your browser:</p>
<p><a href="${ctaUrl}">${ctaUrl}</a></p>
<p>${footerLine}</p>`;
}

/** Escape user-provided values interpolated into email HTML. */
export function escapeHtml(value: string): string {
	return value
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&#39;');
}
