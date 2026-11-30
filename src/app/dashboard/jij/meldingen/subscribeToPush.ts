// What: turns on push notifications on this browser or phone: asks for permission, subscribes to Web Push and stores
// the subscription for the signed-in member. Returns how it ended.
// Why: "Jij › Meldingen" turns push on. The Edge Function send-push sends to every stored subscription, and the
// service worker (src/sw.ts) shows the pushes.
// Use: notify(PUSH_RESULTS[await subscribeToPush()]);

import { getSupabase } from '@/lib/supabase';

// How subscribing ended:
//   subscribed      the subscription is stored; pushes for the signed-in member arrive here
//   denied          the member said no (or blocked notifications for the site before)
//   unsupported     this browser has no Web Push; on an iPhone, only the app on the home screen has it
//   not_configured  NEXT_PUBLIC_VAPID_PUBLIC_KEY is not set (see .env.example)
export type PushSubscribeResult = 'subscribed' | 'denied' | 'unsupported' | 'not_configured';

// The VAPID public key is base64url text; the push manager wants the bytes.
const decodeKey = (base64Url: string): Uint8Array<ArrayBuffer> => {
	const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
	const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);

	return Uint8Array.from(atob(padded), (character) => character.charCodeAt(0));
};

// RLS lets a member add only their own subscription. Call it from a click: browsers only ask for permission after the
// user did something. Throws when the database refuses.
export const subscribeToPush = async (): Promise<PushSubscribeResult> => {
	if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
		return 'unsupported';
	}

	const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

	if (!publicKey) {
		return 'not_configured';
	}

	if ((await Notification.requestPermission()) !== 'granted') {
		return 'denied';
	}

	const registration = await navigator.serviceWorker.ready;
	const subscription =
		(await registration.pushManager.getSubscription()) ??
		(await registration.pushManager.subscribe({
			userVisibleOnly: true,
			applicationServerKey: decodeKey(publicKey),
		}));

	const { endpoint, keys } = subscription.toJSON();

	if (!endpoint || !keys?.p256dh || !keys.auth) {
		return 'unsupported';
	}

	// The same browser subscribing again keeps its endpoint; the row is already there, so that is not an error.
	const { error } = await getSupabase()
		.from('push_subscriptions')
		.upsert(
			{
				endpoint,
				p256dh_key: keys.p256dh,
				auth_secret: keys.auth,
			},
			{
				onConflict: 'endpoint',
				ignoreDuplicates: true,
			},
		);

	if (error) {
		throw error;
	}

	return 'subscribed';
};
