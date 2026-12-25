// Edge Function send-push: sends one notification as a Web Push to every browser or phone where its member installed
// the app (public.push_subscriptions). The database calls it for each new row in public.notifications (the trigger in
// migration send_push), with the notification's id. Nothing is sent when the member switched this kind off in Jij ›
// Meldingen (notification_preferences.push = false; no row means on), and a subscription whose push service answers
// 404 or 410 (the app removed, permission taken back) is deleted, so the next push does not try it again. Every push a
// push service did not accept gets one line in the function's log with that service's own reason, such as Apple's
// VapidPkHashMismatch when this function signs with another key pair than the one the phone subscribed with.
//
// Answers, as JSON { status }: sent (with how many pushes were accepted, refused and removed), refused (the same
// counts, with HTTP 502: pushes were refused and not one was accepted, so the call shows as failed in the function's
// log), muted, not_configured (the VAPID secrets are missing, as on a local stack), not_found (no notification with
// this id), bad_request (no numeric notification_id) or error (the database refused). The trigger does not wait for
// the answer: pg_net keeps it in net._http_response for six hours, and nothing reads it there.

import { withSupabase } from 'npm:@supabase/server@1.9.2';
import webpush from 'npm:web-push@3.6.7';

import { errorResponse, statusResponse } from '../_shared/respond.ts';

type Notification = {
	id: number;
	member_id: number;
	kind: string;
	title: string;
	body: string | null;
	href: string | null;
};

type Subscription = {
	id: number;
	endpoint: string;
	p256dh_key: string;
	auth_secret: string;
};

// What the service worker (src/sw.js) reads from a push.
type PushPayload = {
	title: string;
	body: string | null;
	href: string | null;
	tag: string;
};

// How long a push service keeps trying to deliver to a phone that is offline: one day.
const TIME_TO_LIVE_SECONDS = 24 * 60 * 60;

// The answers of a push service that mean "this install no longer exists".
const GONE_STATUSES = [404, 410];

// How long a push service may take to answer, reading its answer included. pg_net stops waiting for this function
// after 5 seconds, so a push without an answer still ends in a log line, and in this function's answer unless the
// function was slow to start.
const PUSH_TIMEOUT_MS = 4000;

// How much of a push service's answer goes in the log: enough for its reason.
const ANSWER_LENGTH = 200;

// A push as web-push's generateRequestDetails prepares it: encrypted for one install and signed, ready for fetch.
type PushRequest = {
	endpoint: string;
	method: string;
	headers: HeadersInit;
	body: Uint8Array | null;
};

// What a push service answered: its status and the start of what it said. Status 0 means no answer in time or no
// connection. The text is the kind of error (TimeoutError, TypeError), never its message, which holds the endpoint,
// both then and when the status came but the rest of the answer broke off.
type PushAnswer = {
	status: number;
	text: string;
};

// What became of one push:
//   accepted  the push service took it (an answer of 2xx)
//   removed   the push service says the install is gone (GONE_STATUSES), so its subscription is deleted
//   refused   any other answer, or none in time: a key pair or subject it does not accept, too many pushes at once, a
//             service that is down
type PushOutcome = 'accepted' | 'removed' | 'refused';

// Sends one push and gives what its push service answered.
const sendPushRequest = async (request: PushRequest): Promise<PushAnswer> => {
	try {
		const response = await fetch(request.endpoint, {
			method: request.method,
			headers: request.headers,
			body: request.body,
			signal: AbortSignal.timeout(PUSH_TIMEOUT_MS),
		});
		// A status without the rest of its answer still counts: a 410 whose answer broke off is gone all the same.
		const text = response.ok ? '' : await response.text().catch((error: Error) => error.name);

		return { status: response.status, text: text.slice(0, ANSWER_LENGTH) };
	} catch (error) {
		return { status: 0, text: (error as Error).name };
	}
};

// What a push service's status means for the push and its subscription.
const getOutcome = (status: number): PushOutcome => {
	if (status >= 200 && status < 300) {
		return 'accepted';
	}

	return GONE_STATUSES.includes(status) ? 'removed' : 'refused';
};

export default {
	// auth: 'secret': only a caller with the project's secret key gets in. That is the database trigger,
	// which reads the key from Vault; the browser never has it.
	fetch: withSupabase({ auth: 'secret' }, async (req, ctx) => {
		const publicKey = Deno.env.get('VAPID_PUBLIC_KEY');
		const privateKey = Deno.env.get('VAPID_PRIVATE_KEY');
		const subject = Deno.env.get('VAPID_SUBJECT');

		if (!publicKey || !privateKey || !subject) {
			return statusResponse('not_configured', 200);
		}

		const { notification_id: notificationId } = await req.json().catch(() => ({}));

		if (typeof notificationId !== 'number') {
			return statusResponse('bad_request', 400);
		}

		const { data: notification, error: notificationError } = await ctx.supabaseAdmin
			.from('notifications')
			.select('id, member_id, kind, title, body, href')
			.eq('id', notificationId)
			.maybeSingle<Notification>();

		if (notificationError) {
			return errorResponse(notificationError.message);
		}

		if (!notification) {
			return statusResponse('not_found', 404);
		}

		const { data: preference, error: preferenceError } = await ctx.supabaseAdmin
			.from('notification_preferences')
			.select('push')
			.eq('member_id', notification.member_id)
			.eq('kind', notification.kind)
			.maybeSingle<{ push: boolean }>();

		if (preferenceError) {
			return errorResponse(preferenceError.message);
		}

		if (preference?.push === false) {
			return statusResponse('muted', 200);
		}

		const { data: subscriptions, error: subscriptionsError } = await ctx.supabaseAdmin
			.from('push_subscriptions')
			.select('id, endpoint, p256dh_key, auth_secret')
			.eq('member_id', notification.member_id);

		if (subscriptionsError) {
			return errorResponse(subscriptionsError.message);
		}

		const payload: PushPayload = {
			title: notification.title,
			body: notification.body,
			href: notification.href,
			// One notification per row: a second push for the same row replaces the first on the device.
			tag: `notification-${notification.id}`,
		};

		// web-push encrypts the payload for each install and signs the request with the VAPID key; fetch sends it.
		const results = await Promise.all(
			subscriptions.map(async (subscription: Subscription) => {
				const request = webpush.generateRequestDetails(
					{
						endpoint: subscription.endpoint,
						keys: { p256dh: subscription.p256dh_key, auth: subscription.auth_secret },
					},
					JSON.stringify(payload),
					{
						vapidDetails: { subject, publicKey, privateKey },
						TTL: TIME_TO_LIVE_SECONDS,
					},
				);
				const answer = await sendPushRequest(request);
				const outcome = getOutcome(answer.status);

				// Only the service's host and answer: never the full endpoint, a key or what the notification says.
				if (outcome !== 'accepted') {
					const host = new URL(subscription.endpoint).host;

					console.error(
						`push not accepted (${outcome}): notification ${notification.id}, subscription ${subscription.id}, `
						+ `${host}, status ${answer.status}, answer ${JSON.stringify(answer.text)}`,
					);
				}

				return { id: subscription.id, outcome };
			}),
		);

		const counts: Record<PushOutcome, number> = { accepted: 0, refused: 0, removed: 0 };

		for (const result of results) {
			counts[result.outcome] += 1;
		}

		const goneIds = results.filter((result) => result.outcome === 'removed').map((result) => result.id);

		if (goneIds.length > 0) {
			const { error } = await ctx.supabaseAdmin.from('push_subscriptions').delete().in('id', goneIds);

			if (error) {
				return errorResponse(error.message);
			}
		}

		// Some pushes refused and not one accepted: most likely a key pair or subject the push services do not accept,
		// which refuses every push to every phone.
		if (counts.refused > 0 && counts.accepted === 0) {
			return Response.json({ status: 'refused', ...counts }, { status: 502 });
		}

		return Response.json({ status: 'sent', ...counts });
	}),
};
