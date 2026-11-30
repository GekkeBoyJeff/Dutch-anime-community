// Edge Function send-push: sends one notification as a Web Push to every browser or phone where its member
// installed the app (public.push_subscriptions). The database calls it for each new row in
// public.notifications (the trigger in migration send_push), with the notification's id.
//
// It respects Jij › Meldingen: when the member switched this kind of notification off
// (notification_preferences.push = false), nothing is sent. No row for the kind means on.
//
// A push service answers 404 or 410 for an install that is gone (the app removed, permission taken back);
// that subscription is deleted, so the next push does not try it again.
//
// Answers, as JSON { status }:
//   sent            pushed to the member's installs (also gives sent and removed)
//   muted           the member switched this kind off; nothing sent
//   not_configured  the secrets VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY / VAPID_SUBJECT are missing (the local
//                   state); nothing sent
//   not_found       no notification with this id
//   bad_request     the body has no numeric notification_id
//   error           the database refused

import { withSupabase } from 'npm:@supabase/server@1.9.2';
import webpush from 'npm:web-push@3.6.7';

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

// What the service worker (src/sw.ts) reads from a push.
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

const errorResponse = (message: string): Response => Response.json({ status: 'error', message }, { status: 500 });

export default {
	// auth: 'secret': only a caller with the project's secret key gets in. That is the database trigger,
	// which reads the key from Vault; the browser never has it.
	fetch: withSupabase({ auth: 'secret' }, async (req, ctx) => {
		const publicKey = Deno.env.get('VAPID_PUBLIC_KEY');
		const privateKey = Deno.env.get('VAPID_PRIVATE_KEY');
		const subject = Deno.env.get('VAPID_SUBJECT');

		if (!publicKey || !privateKey || !subject) {
			return Response.json({ status: 'not_configured' });
		}

		const { notification_id: notificationId } = await req.json().catch(() => ({}));

		if (typeof notificationId !== 'number') {
			return Response.json({ status: 'bad_request' }, { status: 400 });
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
			return Response.json({ status: 'not_found' }, { status: 404 });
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
			return Response.json({ status: 'muted' });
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

				const response = await fetch(request.endpoint, {
					method: request.method,
					headers: request.headers,
					body: request.body,
				}).catch(() => null);

				return { id: subscription.id, status: response?.status ?? 0 };
			}),
		);

		const goneIds = results.filter((result) => GONE_STATUSES.includes(result.status)).map((result) => result.id);

		if (goneIds.length > 0) {
			const { error } = await ctx.supabaseAdmin.from('push_subscriptions').delete().in('id', goneIds);

			if (error) {
				return errorResponse(error.message);
			}
		}

		return Response.json({
			status: 'sent',
			sent: results.filter((result) => result.status >= 200 && result.status < 300).length,
			removed: goneIds.length,
		});
	}),
};
