// Push notifications for the signed-in member, on "Jij › Meldingen" and in "Kaart afmaken": a switch per kind of
// notification, whether this device gets pushes, and turning push on for it. RLS lets a member read and change only their
// own choices and subscriptions, so no select filters on the member. The Edge Function send-push sends to every stored
// subscription; the service worker (src/sw.ts) shows the pushes.

import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';

import { getSupabase } from '@/data/supabase';
import { useSaveSwitch } from '@/data/useSave';
import { isInstalledApp } from '@/lib/isInstalledApp';
import { notify } from '@/lib/notify';
import type { NotificationItem } from '@/lib/notify';
import type { Enums } from '@/types/database.types';

const loadPushChoices = async () => {
	const { data } = await getSupabase().from('notification_preferences').select('kind, push').throwOnError();

	const choices: Record<Enums<'notification_kind'>, boolean> = {
		events: true,
		reminders: true,
		waitlist: true,
		surveys: true,
		mail: true,
		forms: true,
		// Your own expense claims (rejected, paid) have no switch here: they answer something you did yourself.
		expense_claims: true,
		// A warn has no switch either: it is something the member must hear about.
		moderation: true,
		// Nor a new internal role from "Beheer": it changes what you may do in the dashboard.
		internal_roles: true,
		// Nor a page sent for approval, approved or sent back: it answers something you sent or must decide.
		content: true,
	};

	for (const preference of data) {
		choices[preference.kind] = preference.push;
	}

	return choices;
};

// A switch per kind of notification on "Jij › Meldingen"; a kind without a row is on.
export const pushChoicesQuery = () => queryOptions({
	queryKey: ['me', 'push-choices'],
	queryFn: loadPushChoices,
});

// One choice: whether a kind of notification comes as a push.
type PushChoice = {
	kind: Enums<'notification_kind'>;
	push: boolean;
};

// The saves of all switches share this key, so the hook can tell whether another one is still on its way.
const SAVE_KEY = ['me', 'push-choices', 'save'];

// Stores one choice. There is no upsert: a member may only update the `push` column, and an upsert would also write
// `kind`. So the row is updated, and added when it was not there yet.
const savePushChoice = async ({ kind, push }: PushChoice) => {
	const supabase = getSupabase();
	const { data } = await supabase
		.from('notification_preferences')
		.update({ push })
		.eq('kind', kind)
		.select('kind')
		.throwOnError();

	if (data.length > 0) {
		return;
	}

	await supabase
		.from('notification_preferences')
		.insert({
			kind,
			push,
		})
		.throwOnError();
};

// Saves one switch by itself, without an "Opslaan": the switch moves at once, goes back with a toast when saving
// fails, and the choices load again after the last of several quick switches.
export const useSavePushChoice = () => {
	const queryClient = useQueryClient();
	const { queryKey } = pushChoicesQuery();

	// Puts one choice in the loaded choices.
	const showPush = (kind: Enums<'notification_kind'>, push: boolean) => queryClient.setQueryData(queryKey, (choices) => choices && {
		...choices,
		[kind]: push,
	});

	return useSaveSwitch({
		queryKey,
		mutationKey: SAVE_KEY,
		save: savePushChoice,
		show: ({ kind, push }: PushChoice, isBack) => showPush(kind, isBack ? !push : push),
		failure: 'Je keuze is niet opgeslagen. Probeer het nog eens.',
		refresh: queryKey,
	});
};

// Whether this browser has Web Push at all; on an iPhone, only the app on the home screen has it.
const hasPush = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

// This device's service worker, once it is active, as a push subscription needs; undefined when the page has none (the
// dev server registers none). navigator.serviceWorker.ready never settles without one, so the registration is asked
// for first.
const findWorkerRegistration = async () => {
	const registration = await navigator.serviceWorker.getRegistration();

	return registration && navigator.serviceWorker.ready;
};

// Whether this phone or browser gets the signed-in member's pushes:
//   registered    it has a push subscription, and that subscription is stored for the member
//   unregistered  it can get pushes, but nothing is stored for the member yet (or it has no service worker)
//   home_screen   an iPhone or iPad in the browser: only the app on the home screen gets pushes there
//   unsupported   it has no Web Push
export type PushDevice = 'registered' | 'unregistered' | 'home_screen' | 'unsupported';

// Whether this is an iPhone or iPad. An iPad says it is a Mac, but a Mac has no touch screen.
const isIos = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1);

const loadPushDevice = async (): Promise<PushDevice> => {
	if (!hasPush()) {
		return isIos() && !isInstalledApp() ? 'home_screen' : 'unsupported';
	}

	const registration = await findWorkerRegistration();
	const subscription = await registration?.pushManager.getSubscription();

	if (!subscription) {
		return 'unregistered';
	}

	// Only the member's own rows come back, so a subscription this browser holds for someone else who signed in here
	// counts as not registered.
	const { data } = await getSupabase()
		.from('push_subscriptions')
		.select('id')
		.eq('endpoint', subscription.endpoint)
		.throwOnError();

	return data.length > 0 ? 'registered' : 'unregistered';
};

// Whether this device gets pushes, on "Jij › Meldingen" in place of "Meldingen aanzetten op dit apparaat".
export const pushDeviceQuery = () => queryOptions({
	queryKey: ['me', 'push-device'],
	queryFn: loadPushDevice,
});

// What the page and the toast say on a device without Web Push.
export const UNSUPPORTED_PUSH_TEXT = 'Dit apparaat krijgt geen meldingen. Zet het dashboard eerst als app op je telefoon.';

// How subscribing ended:
//   subscribed      the subscription is stored; pushes for the signed-in member arrive here
//   denied          the member said no (or blocked notifications for the site before)
//   unsupported     this browser has no Web Push; on an iPhone, only the app on the home screen has it
//   not_configured  NEXT_PUBLIC_VAPID_PUBLIC_KEY is not set (see .env.example)
export type PushSubscribeResult = 'subscribed' | 'denied' | 'unsupported' | 'not_configured';

// What the toast says after trying to turn push on for this device.
const PUSH_RESULT_TOASTS: Record<PushSubscribeResult, NotificationItem> = {
	subscribed: { title: 'Meldingen staan aan op dit apparaat.' },
	denied: {
		type: 'error',
		title: 'Je browser houdt meldingen tegen. Zet ze aan in de instellingen van je browser.',
	},
	unsupported: {
		type: 'error',
		title: UNSUPPORTED_PUSH_TEXT,
	},
	not_configured: {
		type: 'error',
		title: 'Meldingen zijn nog niet ingesteld voor het dashboard.',
	},
};

// Says in a toast how turning push on for this device ended.
export const tellPushResult = (result: PushSubscribeResult) => notify(PUSH_RESULT_TOASTS[result]);

// The VAPID public key is base64url text; the push manager wants the bytes.
const decodeKey = (base64Url: string): Uint8Array<ArrayBuffer> => {
	const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
	const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);

	return Uint8Array.from(atob(padded), (character) => character.charCodeAt(0));
};

// RLS lets a member add only their own subscription. Throws when the database refuses.
const subscribeToPush = async (): Promise<PushSubscribeResult> => {
	if (!hasPush()) {
		return 'unsupported';
	}

	const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

	if (!publicKey) {
		return 'not_configured';
	}

	if ((await Notification.requestPermission()) !== 'granted') {
		return 'denied';
	}

	const registration = await findWorkerRegistration();

	if (!registration) {
		return 'unsupported';
	}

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
	await getSupabase()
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
		)
		.throwOnError();

	return 'subscribed';
};

// Turns push on for this browser or phone: "Meldingen aanzetten", or turning a kind on while the device gets no pushes
// yet. Call it from a click: browsers only ask for permission after the user did something. onResult is called with how
// it ended: a toast (tellPushResult), or the next step of "Kaart afmaken". That differs per screen, so it is written with
// useMutation itself; it stays pending until whether the device gets pushes has loaded again.
export const useSubscribeToPush = (onResult: (result: PushSubscribeResult) => void) => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: subscribeToPush,
		onSuccess: (result) => {
			onResult(result);

			return queryClient.invalidateQueries({ queryKey: pushDeviceQuery().queryKey });
		},
		onError: () => notify({
			type: 'error',
			title: 'Meldingen aanzetten is niet gelukt. Probeer het nog eens.',
		}),
	});
};
