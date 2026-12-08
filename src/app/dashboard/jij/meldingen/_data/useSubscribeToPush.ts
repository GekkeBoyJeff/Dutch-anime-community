// What: turns on push notifications on this browser or phone: asks for permission, subscribes to Web Push and stores
// the subscription for the signed-in member; a toast says how it ended.
// Why: "Jij › Meldingen" turns push on. The Edge Function send-push sends to every stored subscription, and the
// service worker (src/sw.ts) shows the pushes.
// Use: const subscribe = useSubscribeToPush(); subscribe.mutate(); from a click: browsers only ask for permission after
// the user did something.

'use client';

import { useMutation } from '@tanstack/react-query';

import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';
import type { NotificationItem } from '@/materials/components/Notification/Notification';

// How subscribing ended:
//   subscribed      the subscription is stored; pushes for the signed-in member arrive here
//   denied          the member said no (or blocked notifications for the site before)
//   unsupported     this browser has no Web Push; on an iPhone, only the app on the home screen has it
//   not_configured  NEXT_PUBLIC_VAPID_PUBLIC_KEY is not set (see .env.example)
type PushSubscribeResult = 'subscribed' | 'denied' | 'unsupported' | 'not_configured';

// What the toast says after trying to turn push on for this device.
const PUSH_RESULTS: Record<PushSubscribeResult, NotificationItem> = {
	subscribed: { title: 'Meldingen staan aan op dit apparaat.' },
	denied: {
		type: 'error',
		title: 'Je browser houdt meldingen tegen. Zet ze aan in de instellingen van je browser.',
	},
	unsupported: {
		type: 'error',
		title: 'Dit apparaat krijgt geen meldingen. Zet het dashboard eerst als app op je telefoon.',
	},
	not_configured: {
		type: 'error',
		title: 'Meldingen zijn nog niet ingesteld voor het dashboard.',
	},
};

// The VAPID public key is base64url text; the push manager wants the bytes.
const decodeKey = (base64Url: string): Uint8Array<ArrayBuffer> => {
	const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
	const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);

	return Uint8Array.from(atob(padded), (character) => character.charCodeAt(0));
};

// RLS lets a member add only their own subscription. Throws when the database refuses.
const subscribeToPush = async (): Promise<PushSubscribeResult> => {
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

export const useSubscribeToPush = () => useMutation({
	mutationFn: subscribeToPush,
	onSuccess: (result) => notify(PUSH_RESULTS[result]),
	onError: () => notify({
		type: 'error',
		title: 'Meldingen aanzetten is niet gelukt. Probeer het nog eens.',
	}),
});
