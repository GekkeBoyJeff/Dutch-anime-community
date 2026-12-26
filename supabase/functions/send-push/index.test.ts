// What send-push answers and logs for each answer of a push service, with its Deno packages, the database and the push
// services played by the fakes below.

import { createClient } from '@supabase/supabase-js';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import sendPush from './index.ts';

// The secrets of the function, as a hosted project holds them.
const SECRETS: Record<string, string> = {
	VAPID_PUBLIC_KEY: 'vapid-public-key',
	VAPID_PRIVATE_KEY: 'vapid-private-key',
	VAPID_SUBJECT: 'mailto:test@example.org',
};

const NOTIFICATION = {
	id: 25,
	member_id: 9,
	kind: 'mail',
	title: 'Nieuwe mail op info@',
	body: 'Een afzender · Een onderwerp',
	href: '/dashboard/berichten/mail/?id=8',
};

// What the rows hold, and every request to the database, as "METHOD /table?query".
const database = vi.hoisted(() => ({
	isMuted: false,
	subscriptions: [] as { id: number; endpoint: string; p256dh_key: string; auth_secret: string }[],
	requests: [] as string[],
}));

// Answers a request of the Supabase client from the rows in `database`, and notes it there.
// input: the address the client asks for, with the table and the query
// init: its method, which is GET when it is not given
const answerDatabase = async (input: RequestInfo | URL, init?: RequestInit) => {
	const url = new URL(input instanceof Request ? input.url : input);
	const table = url.pathname.replace('/rest/v1/', '');
	const rows: Record<string, unknown[]> = {
		notifications: url.searchParams.get('id') === `eq.${NOTIFICATION.id}` ? [NOTIFICATION] : [],
		notification_preferences: database.isMuted ? [{ push: false }] : [],
		push_subscriptions: database.subscriptions,
	};

	database.requests.push(`${init?.method ?? 'GET'} /${table}${decodeURIComponent(url.search)}`);

	if (init?.method === 'DELETE') {
		return new Response(null, { status: 204 });
	}

	return new Response(JSON.stringify(rows[table]), { headers: { 'Content-Type': 'application/json' } });
};

const supabaseAdmin = createClient('http://localhost:54321', 'secret-key-of-the-test', {
	auth: {
		persistSession: false,
		autoRefreshToken: false,
	},
	global: { fetch: answerDatabase },
});

vi.mock('npm:@supabase/server@1.9.2', () => ({
	withSupabase: (_options: unknown, handler: (req: Request, ctx: unknown) => Promise<Response>) => (req: Request) => handler(req, { supabaseAdmin }),
}));

vi.mock('npm:web-push@3.6.7', () => ({
	default: {
		generateRequestDetails: (subscription: { endpoint: string }, payload: string, options: { vapidDetails: { publicKey: string } }) => ({
			endpoint: subscription.endpoint,
			method: 'POST',
			headers: { Authorization: `vapid k=${options.vapidDetails.publicKey}` },
			body: new TextEncoder().encode(payload),
		}),
	},
}));

// Every request the function sent, with the signal it gave fetch.
const pushes: { endpoint: string; signal?: AbortSignal | null }[] = [];

// Where the push service of -redirect sends a push: an address on the inside of a cloud, which no push service is.
const REDIRECT_LOCATION = 'http://169.254.169.254/latest/meta-data/';

// The answer of -huge: 5 MB, given in pieces of 100 bytes only as they are read.
// given: how many bytes were read from it
// isCancelled: whether the reader stopped it
const HUGE_ANSWER_BYTES = 5 * 1024 * 1024;
const hugeAnswer = { given: 0, isCancelled: false };

const makeHugeAnswer = () => new ReadableStream<Uint8Array>({
	pull: (controller) => {
		controller.enqueue(new TextEncoder().encode('x'.repeat(100)));
		hugeAnswer.given += 100;

		if (hugeAnswer.given >= HUGE_ANSWER_BYTES) {
			controller.close();
		}
	},
	cancel: () => {
		hugeAnswer.isCancelled = true;
	},
});

// A push service: an endpoint ending in -201, -403 and so on answers with that status, and Apple's reason for it.
// One ending in -no-answer gives no answer in time, -long answers 403 with 500 characters, -huge answers 403 with
// HUGE_ANSWER_BYTES, and -broken answers 410 and then breaks off. -redirect answers 302 to REDIRECT_LOCATION, and, as
// fetch does, that redirect is followed unless the function says otherwise.
const answerPush = async (input: RequestInfo | URL, init?: RequestInit) => {
	const endpoint = String(input);
	const answer = endpoint.split('-').at(-1);

	pushes.push({ endpoint, signal: init?.signal });

	if (answer === 'answer') {
		throw new DOMException('Signal timed out.', 'TimeoutError');
	}

	if (answer === 'long') {
		return new Response('x'.repeat(500), { status: 403 });
	}

	if (answer === 'huge') {
		return new Response(makeHugeAnswer(), { status: 403 });
	}

	if (answer === 'redirect' && init?.redirect === 'manual') {
		return new Response(null, { status: 302, headers: { Location: REDIRECT_LOCATION } });
	}

	if (answer === 'redirect' && init?.redirect === 'error') {
		throw new TypeError('redirect');
	}

	if (answer === 'redirect') {
		pushes.push({ endpoint: REDIRECT_LOCATION });

		return new Response(null, { status: 201 });
	}

	if (answer === 'broken') {
		const brokenAnswer = new ReadableStream({ start: (controller) => controller.error(new TypeError('connection reset')) });

		return new Response(brokenAnswer, { status: 410 });
	}

	const reason = { 403: 'VapidPkHashMismatch', 404: 'BadPath', 410: 'Unregistered', 429: 'TooManyRequests' }[Number(answer)];

	return new Response(reason ? JSON.stringify({ reason }) : '', { status: Number(answer) });
};

// A subscription with id `id` whose push service gives the answer `answer` (201, 403, no-answer …).
// address: where the push service is, Apple's unless a test gives another
const makeSubscription = (id: number, answer: string, address = 'https://web.push.apple.com') => ({
	id,
	endpoint: `${address}/secret-device-token-${id}-${answer}`,
	p256dh_key: `browser-public-key-${id}`,
	auth_secret: `browser-auth-secret-${id}`,
});

// Calls the function as the database's trigger does, and gives its HTTP status, its answer and the lines it logged.
// body: what the trigger sends; the notification's id unless a test gives another
const callSendPush = async (body: unknown = { notification_id: NOTIFICATION.id }) => {
	const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
	const response = await sendPush.fetch(new Request('http://localhost/functions/v1/send-push', {
		method: 'POST',
		body: JSON.stringify(body),
	}));
	const lines = log.mock.calls.map(([line]) => String(line));

	log.mockRestore();

	return {
		status: response.status,
		answer: await response.json(),
		lines,
	};
};

beforeEach(() => {
	vi.stubGlobal('Deno', { env: { get: (name: string) => SECRETS[name] } });
	vi.stubGlobal('fetch', answerPush);
	database.isMuted = false;
	database.subscriptions = [];
	database.requests.length = 0;
	pushes.length = 0;
	hugeAnswer.given = 0;
	hugeAnswer.isCancelled = false;
});

describe('a push the push service accepts', () => {
	test('is counted as accepted, without a line in the log', async () => {
		database.subscriptions = [makeSubscription(1, '201')];

		await expect(callSendPush()).resolves.toEqual({
			status: 200,
			answer: { status: 'sent', accepted: 1, refused: 0, removed: 0 },
			lines: [],
		});
	});
});

describe('a push the push service refuses', () => {
	test('answers 502 when none was accepted, and logs the reason, whatever the refusal', async () => {
		database.subscriptions = [makeSubscription(1, '403'), makeSubscription(2, '429')];

		await expect(callSendPush()).resolves.toEqual({
			status: 502,
			answer: { status: 'refused', accepted: 0, refused: 2, removed: 0 },
			lines: [
				'push not accepted (refused): notification 25, subscription 1, web.push.apple.com, status 403, answer "{\\"reason\\":\\"VapidPkHashMismatch\\"}"',
				'push not accepted (refused): notification 25, subscription 2, web.push.apple.com, status 429, answer "{\\"reason\\":\\"TooManyRequests\\"}"',
			],
		});
		expect(database.requests).not.toContainEqual(expect.stringMatching(/^DELETE/));
	});

	test('counts no answer in time as refused, with the kind of error', async () => {
		const timeout = vi.spyOn(AbortSignal, 'timeout');

		database.subscriptions = [makeSubscription(1, 'no-answer')];

		await expect(callSendPush()).resolves.toEqual({
			status: 502,
			answer: { status: 'refused', accepted: 0, refused: 1, removed: 0 },
			lines: ['push not accepted (refused): notification 25, subscription 1, web.push.apple.com, status 0, answer "TimeoutError"'],
		});
		// Under the 5 seconds pg_net waits for the function, so the log line and the answer come before it stops.
		expect(timeout).toHaveBeenCalledWith(4000);
		expect(pushes[0]?.signal).toBe(timeout.mock.results[0]?.value);

		timeout.mockRestore();
	});

	test('logs only the first 200 characters of what the push service answered', async () => {
		database.subscriptions = [makeSubscription(1, 'long')];

		const { lines } = await callSendPush();

		expect(lines).toEqual([`push not accepted (refused): notification 25, subscription 1, web.push.apple.com, status 403, answer "${'x'.repeat(200)}"`]);
	});

	test('reads at most a small piece of an answer of several megabytes, and then stops reading it', async () => {
		database.subscriptions = [makeSubscription(1, 'huge')];

		const { lines } = await callSendPush();

		expect(lines).toEqual([`push not accepted (refused): notification 25, subscription 1, web.push.apple.com, status 403, answer "${'x'.repeat(200)}"`]);
		// Of the 5 MB: the 800 bytes that 200 characters take at most, and the piece the answer had ready beside them.
		expect(hugeAnswer.given).toBeLessThanOrEqual(1024);
		expect(hugeAnswer.isCancelled).toBe(true);
	});

	test('does not follow a redirect: its 3xx counts as refused, and the address it points to is not called', async () => {
		database.subscriptions = [makeSubscription(1, 'redirect')];

		await expect(callSendPush()).resolves.toEqual({
			status: 502,
			answer: { status: 'refused', accepted: 0, refused: 1, removed: 0 },
			lines: ['push not accepted (refused): notification 25, subscription 1, web.push.apple.com, status 302, answer ""'],
		});
		expect(pushes.map((push) => push.endpoint)).toEqual([makeSubscription(1, 'redirect').endpoint]);
	});

	test('answers 200 when another push was accepted, and still logs the refused one', async () => {
		database.subscriptions = [makeSubscription(1, '201'), makeSubscription(2, '403')];

		const { status, answer, lines } = await callSendPush();

		expect(status).toBe(200);
		expect(answer).toEqual({ status: 'sent', accepted: 1, refused: 1, removed: 0 });
		expect(lines).toHaveLength(1);
	});

	test('logs only the host and the answer: never the endpoint in full, a key or what the notification says', async () => {
		database.subscriptions = [makeSubscription(1, '403'), makeSubscription(2, '410'), makeSubscription(3, 'no-answer')];

		const { lines } = await callSendPush();
		const log = lines.join('\n');

		expect(lines).toHaveLength(3);

		for (const secret of ['secret-device-token', 'browser-public-key', 'browser-auth-secret', ...Object.values(SECRETS), NOTIFICATION.title, NOTIFICATION.body, NOTIFICATION.href]) {
			expect(log).not.toContain(secret);
		}
	});
});

describe('a push to a push service the browsers use', () => {
	test('is sent to each of them: Google for Chrome, Apple, Mozilla for Firefox and Microsoft for Edge', async () => {
		database.subscriptions = [
			makeSubscription(1, '201', 'https://fcm.googleapis.com/fcm/send'),
			makeSubscription(2, '201', 'https://fcm.googleapis.com/wp'),
			makeSubscription(3, '201', 'https://web.push.apple.com'),
			makeSubscription(4, '201', 'https://updates.push.services.mozilla.com/wpush/v2'),
			makeSubscription(5, '201', 'https://wns2-par02p.notify.windows.com/w/?token='),
		];

		await expect(callSendPush()).resolves.toEqual({
			status: 200,
			answer: { status: 'sent', accepted: 5, refused: 0, removed: 0 },
			lines: [],
		});
		expect(pushes.map((push) => push.endpoint)).toEqual(database.subscriptions.map((subscription) => subscription.endpoint));
	});
});

describe('a subscription whose address is not one of a push service', () => {
	test('is not called over http, counts as refused, makes the call fail when nothing else was accepted, and keeps its row', async () => {
		database.subscriptions = [makeSubscription(1, '201', 'http://web.push.apple.com')];

		await expect(callSendPush()).resolves.toEqual({
			status: 502,
			answer: { status: 'refused', accepted: 0, refused: 1, removed: 0 },
			lines: ['push not sent (not an https address of a push service): notification 25, subscription 1, host "web.push.apple.com"'],
		});
		expect(pushes).toEqual([]);
		expect(database.requests).not.toContainEqual(expect.stringMatching(/^DELETE/));
	});

	test('is not called at a host that is not a push service, nor when it is no address at all', async () => {
		database.subscriptions = [
			makeSubscription(1, '201', 'https://push.example.org'),
			makeSubscription(2, '201', 'https://169.254.169.254'),
			{ ...makeSubscription(3, '201'), endpoint: 'no address' },
		];

		await expect(callSendPush()).resolves.toEqual({
			status: 502,
			answer: { status: 'refused', accepted: 0, refused: 3, removed: 0 },
			lines: [
				'push not sent (not an https address of a push service): notification 25, subscription 1, host "push.example.org"',
				'push not sent (not an https address of a push service): notification 25, subscription 2, host "169.254.169.254"',
				'push not sent (not an https address of a push service): notification 25, subscription 3, host ""',
			],
		});
		expect(pushes).toEqual([]);
	});

	test('is not called at a host that only ends in the name of a push service', async () => {
		database.subscriptions = [
			makeSubscription(1, '201', 'https://evilpush.apple.com'),
			makeSubscription(2, '201', 'https://notfcm.googleapis.com'),
		];

		await expect(callSendPush()).resolves.toMatchObject({ status: 502, answer: { refused: 2 } });
		expect(pushes).toEqual([]);
	});

	test('is not called at a host that only begins with the name of a push service', async () => {
		database.subscriptions = [
			makeSubscription(1, '201', 'https://push.apple.com.example.org'),
			makeSubscription(2, '201', 'https://fcm.googleapis.com.example.org'),
		];

		await expect(callSendPush()).resolves.toMatchObject({ status: 502, answer: { refused: 2 } });
		expect(pushes).toEqual([]);
	});

	test('is logged with its host only, never its path, and the other pushes still go', async () => {
		database.subscriptions = [makeSubscription(1, '201', 'https://push.example.org:8443'), makeSubscription(2, '201')];

		const { status, answer, lines } = await callSendPush();

		expect(status).toBe(200);
		expect(answer).toEqual({ status: 'sent', accepted: 1, refused: 1, removed: 0 });
		expect(lines).toEqual(['push not sent (not an https address of a push service): notification 25, subscription 1, host "push.example.org:8443"']);
		expect(lines.join('\n')).not.toContain('secret-device-token');
	});
});

describe('a push to an install that is gone', () => {
	test('removes its subscription, counts it as removed and not as refused, and logs it', async () => {
		database.subscriptions = [makeSubscription(1, '404'), makeSubscription(2, '410')];

		const { status, answer, lines } = await callSendPush();

		expect(status).toBe(200);
		expect(answer).toEqual({ status: 'sent', accepted: 0, refused: 0, removed: 2 });
		expect(lines).toEqual([
			'push not accepted (removed): notification 25, subscription 1, web.push.apple.com, status 404, answer "{\\"reason\\":\\"BadPath\\"}"',
			'push not accepted (removed): notification 25, subscription 2, web.push.apple.com, status 410, answer "{\\"reason\\":\\"Unregistered\\"}"',
		]);
		expect(database.requests).toContain('DELETE /push_subscriptions?id=in.(1,2)');
	});

	test('removes it also when the rest of the answer after its 410 breaks off', async () => {
		database.subscriptions = [makeSubscription(1, 'broken')];

		await expect(callSendPush()).resolves.toEqual({
			status: 200,
			answer: { status: 'sent', accepted: 0, refused: 0, removed: 1 },
			lines: ['push not accepted (removed): notification 25, subscription 1, web.push.apple.com, status 410, answer "TypeError"'],
		});
		expect(database.requests).toContain('DELETE /push_subscriptions?id=in.(1)');
	});
});

describe('the other answers', () => {
	test('stay as they were: no phone, muted, not found, bad request and not configured', async () => {
		await expect(callSendPush()).resolves.toMatchObject({ status: 200, answer: { status: 'sent', accepted: 0, refused: 0, removed: 0 } });

		database.isMuted = true;
		database.subscriptions = [makeSubscription(1, '201')];

		await expect(callSendPush()).resolves.toMatchObject({ status: 200, answer: { status: 'muted' } });
		await expect(callSendPush({ notification_id: 26 })).resolves.toMatchObject({ status: 404, answer: { status: 'not_found' } });
		await expect(callSendPush({ notification_id: '25' })).resolves.toMatchObject({ status: 400, answer: { status: 'bad_request' } });

		vi.stubGlobal('Deno', { env: { get: () => undefined } });

		await expect(callSendPush()).resolves.toMatchObject({ status: 200, answer: { status: 'not_configured' } });
		expect(pushes).toEqual([]);
	});
});
