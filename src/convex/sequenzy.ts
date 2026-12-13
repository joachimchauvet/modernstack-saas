const DEFAULT_SEQUENZY_API_URL = 'https://api.sequenzy.com/api/v1/transactional/send';

export interface SequenzyEmailPayload {
	from: string;
	to: string | string[];
	subject: string;
	html: string;
	replyTo?: string;
}

export async function sendViaSequenzy(
	payload: SequenzyEmailPayload,
	options: { apiKey: string; apiUrl?: string }
): Promise<{ emailSendId?: string }> {
	const endpoint = options.apiUrl?.trim() || DEFAULT_SEQUENZY_API_URL;
	const res = await fetch(endpoint, {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json',
			Authorization: `Bearer ${options.apiKey}`
		},
		body: JSON.stringify({
			from: payload.from,
			to: payload.to,
			subject: payload.subject,
			body: payload.html,
			...(payload.replyTo ? { replyTo: payload.replyTo } : {})
		})
	});

	const data = (await res.json().catch(() => null)) as {
		success?: boolean;
		emailSendId?: string;
		error?: string;
	} | null;

	if (!res.ok || data?.success === false) {
		throw new Error(
			`Sequenzy API error (${res.status}): ${data?.error ?? 'Request failed'}`
		);
	}

	return { emailSendId: data?.emailSendId };
}
