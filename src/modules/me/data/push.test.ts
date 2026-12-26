// Whether this device gets pushes (pushDeviceQuery), turning push on (subscribeToPush) and whether the dashboard asks
// about it (pushQuestionQuery), with a fake push manager and the real Supabase client on a fetch that answers from a
// list of stored endpoints.

import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { createQueryClient } from '@/data/createQueryClient';
import type { OwnMember } from '@/data/viewer';

import { pushDeviceQuery, pushQuestionQuery, rememberPushAnswer, subscribeToPush } from './push';

vi.mock('@/lib/notify', () => ({ notify: vi.fn() }));

// The endpoints stored for the signed-in member, and every request the Supabase client sends, as "METHOD path?query".
const database = vi.hoisted(() => {
	const endpoints = new Set<string>();
	const requests: string[] = [];

	// Answers a request of the Supabase client from the stored endpoints, and notes it in `requests`.
	// input: the address the client asks for, with the endpoint in its query
	// init: its method (GET when it is not given) and, for a POST, the row
	const answer = async (input: RequestInfo | URL, init?: RequestInit) => {
		const url = new URL(input instanceof Request ? input.url : input);
		const method = init?.method ?? 'GET';
		const endpoint = url.searchParams.get('endpoint')?.replace(/^eq\./, '') ?? '';

		requests.push(`${method} ${url.pathname}${url.search}`);

		if (method === 'GET') {
			const rows = endpoints.has(endpoint) ? [{ id: 1 }] : [];

			return new Response(JSON.stringify(rows), { headers: { 'Content-Type': 'application/json' } });
		}

		if (method === 'DELETE') {
			endpoints.delete(endpoint);

			return new Response(null, { status: 204 });
		}

		const row = JSON.parse(String(init?.body));

		endpoints.add(row.endpoint);

		return new Response(null, { status: 201 });
	};

	return {
		endpoints,
		requests,
		answer,
	};
});

vi.mock('@/data/supabase', async () => {
	const { createClient } = await import('@supabase/supabase-js');
	const client = createClient('http://localhost:54321', 'publishable-key-of-the-test', {
		auth: {
			persistSession: false,
			autoRefreshToken: false,
		},
		global: { fetch: database.answer },
	});

	return { getSupabase: () => client };
});

// A VAPID public key of 65 bytes that are all `byte`: as the base64url text a build holds, and as the bytes a
// subscription gives back.
const makeKey = (byte: number) => {
	const bytes = new Uint8Array(65).fill(byte);
	const text = btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');

	return {
		text,
		bytes,
	};
};

const BUILD_KEY = makeKey(4);
const OTHER_KEY = makeKey(7);

// A subscription as the browser holds it, with what push.ts reads of it.
type FakeSubscription = {
	endpoint: string;
	options: { applicationServerKey: ArrayBuffer };
	toJSON: () => { endpoint: string; keys: { p256dh: string; auth: string } };
	unsubscribe: () => Promise<boolean>;
};

// A subscription made with the key `key` (its bytes), at the address `endpoint`.
const makeSubscription = (endpoint: string, key: Uint8Array): FakeSubscription => ({
	endpoint,
	options: { applicationServerKey: key.slice().buffer },
	toJSON: () => ({
		endpoint,
		keys: {
			p256dh: 'browser-public-key',
			auth: 'browser-auth-secret',
		},
	}),
	unsubscribe: vi.fn(async () => true),
});

// This browser: whether notifications are allowed, the subscription it holds, and the push manager of its worker,
// which makes a new subscription at the address new-endpoint.
const browser = {
	permission: 'granted' as NotificationPermission,
	subscription: null as FakeSubscription | null,
	pushManager: {
		getSubscription: async () => browser.subscription,
		subscribe: vi.fn(async (options: { applicationServerKey: Uint8Array }) => {
			browser.subscription = makeSubscription('https://push.example/new-endpoint', options.applicationServerKey);

			return browser.subscription;
		}),
	},
};

const FakeNotification = {
	get permission() {
		return browser.permission;
	},
	requestPermission: async () => browser.permission,
};

// A browser with Web Push, as a phone's app on the home screen or a computer's browser has it.
const openBrowserWithPush = () => {
	const registration = { pushManager: browser.pushManager };

	vi.stubGlobal('navigator', {
		userAgent: 'Mozilla/5.0 (Windows NT 10.0) Chrome/150.0',
		maxTouchPoints: 0,
		serviceWorker: {
			getRegistration: async () => registration,
			ready: Promise.resolve(registration),
		},
	});
	vi.stubGlobal('window', {
		PushManager: class {},
		Notification: FakeNotification,
		matchMedia: () => ({ matches: false }),
	});
	vi.stubGlobal('Notification', FakeNotification);
};

// A browser without Web Push, on a computer or as an iPhone's Safari has it outside the app on the home screen.
const openBrowserWithoutPush = (userAgent: string) => {
	vi.stubGlobal('navigator', {
		userAgent,
		maxTouchPoints: 5,
	});
	vi.stubGlobal('window', { matchMedia: () => ({ matches: false }) });
};

const loadPushDevice = () => createQueryClient().fetchQuery(pushDeviceQuery());

beforeEach(() => {
	vi.unstubAllGlobals();
	vi.stubEnv('NEXT_PUBLIC_VAPID_PUBLIC_KEY', BUILD_KEY.text);
	database.endpoints.clear();
	database.requests.length = 0;
	browser.permission = 'granted';
	browser.subscription = null;
	browser.pushManager.subscribe.mockClear();
	openBrowserWithPush();
});

describe('whether this device gets pushes', () => {
	test('is registered when notifications are allowed and it holds a stored subscription with the build key', async () => {
		browser.subscription = makeSubscription('https://push.example/current', BUILD_KEY.bytes);
		database.endpoints.add('https://push.example/current');

		await expect(loadPushDevice()).resolves.toBe('registered');
	});

	test('is unregistered when its subscription was made with another key, also when it is stored', async () => {
		browser.subscription = makeSubscription('https://push.example/old', OTHER_KEY.bytes);
		database.endpoints.add('https://push.example/old');

		await expect(loadPushDevice()).resolves.toBe('unregistered');
		expect(database.requests).toEqual([]);
	});

	test('is unregistered when its subscription is not stored for this member, or when it holds none', async () => {
		browser.subscription = makeSubscription('https://push.example/someone-else', BUILD_KEY.bytes);

		await expect(loadPushDevice()).resolves.toBe('unregistered');

		browser.subscription = null;

		await expect(loadPushDevice()).resolves.toBe('unregistered');
	});

	test('is denied when notifications are blocked, also with a stored subscription', async () => {
		browser.permission = 'denied';
		browser.subscription = makeSubscription('https://push.example/current', BUILD_KEY.bytes);
		database.endpoints.add('https://push.example/current');

		await expect(loadPushDevice()).resolves.toBe('denied');
		expect(database.requests).toEqual([]);
	});

	test('is unsupported in a browser without Web Push', async () => {
		openBrowserWithoutPush('Mozilla/5.0 (Windows NT 10.0) Firefox/150.0');

		await expect(loadPushDevice()).resolves.toBe('unsupported');
	});

	test('is home_screen on an iPhone outside the app on the home screen', async () => {
		openBrowserWithoutPush('Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) Safari/604.1');

		await expect(loadPushDevice()).resolves.toBe('home_screen');
	});
});

describe('turning push on for this device', () => {
	test('replaces a subscription made with another key, and its stored row, without a second question', async () => {
		const old = makeSubscription('https://push.example/old', OTHER_KEY.bytes);

		browser.subscription = old;
		database.endpoints.add('https://push.example/old');

		await expect(subscribeToPush()).resolves.toBe('subscribed');
		expect(old.unsubscribe).toHaveBeenCalledOnce();
		expect(browser.pushManager.subscribe).toHaveBeenCalledWith({
			userVisibleOnly: true,
			applicationServerKey: BUILD_KEY.bytes,
		});
		expect(database.requests).toEqual([
			'DELETE /rest/v1/push_subscriptions?endpoint=eq.https%3A%2F%2Fpush.example%2Fold',
			'POST /rest/v1/push_subscriptions?on_conflict=endpoint',
		]);
		expect([...database.endpoints]).toEqual(['https://push.example/new-endpoint']);
		await expect(loadPushDevice()).resolves.toBe('registered');
	});

	test('keeps a subscription made with the build key, so no working one on a shared device is taken away', async () => {
		const current = makeSubscription('https://push.example/current', BUILD_KEY.bytes);

		browser.subscription = current;

		await expect(subscribeToPush()).resolves.toBe('subscribed');
		expect(current.unsubscribe).not.toHaveBeenCalled();
		expect(browser.pushManager.subscribe).not.toHaveBeenCalled();
		expect(database.requests).toEqual(['POST /rest/v1/push_subscriptions?on_conflict=endpoint']);
	});

	test('changes nothing when notifications are blocked', async () => {
		const current = makeSubscription('https://push.example/old', OTHER_KEY.bytes);

		browser.permission = 'denied';
		browser.subscription = current;

		await expect(subscribeToPush()).resolves.toBe('denied');
		expect(current.unsubscribe).not.toHaveBeenCalled();
		expect(browser.pushManager.subscribe).not.toHaveBeenCalled();
		expect(database.requests).toEqual([]);
	});
});

describe('whether the dashboard asks about notifications on this device', () => {
	const OWN: OwnMember = {
		id: 1,
		name: 'Name Surname',
		handle: '@name',
		rankLabel: 'Lid',
		rank: 'member',
		joinedAt: '2026-01-10T12:00:00Z',
		roles: [],
		isOyabun: false,
		isWebDeveloper: false,
	};
	const CARD = {
		rank: 'member',
		rankLabel: 'Lid',
		name: 'Name Surname',
		handle: '@name',
		favoriteAnime: '',
		visits: 0,
	};

	// What the dashboard opens with, for a member whose card, as the cache holds it, has the steps `answeredSteps`
	// answered.
	const findQuestion = (answeredSteps: string[]) => {
		const client = createQueryClient();

		client.setQueryData(['me', 'card'], {
			answeredSteps,
			card: CARD,
		});

		return client.fetchQuery(pushQuestionQuery(OWN));
	};

	beforeEach(() => {
		const storage = new Map<string, string>();

		vi.stubGlobal('localStorage', {
			getItem: (key: string) => storage.get(key) ?? null,
			setItem: (key: string, value: string) => storage.set(key, value),
		});
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	test('asks on a device without notifications, with its state and the card, once the card is finished', async () => {
		await expect(findQuestion(['name', 'notifications'])).resolves.toEqual({
			device: 'unregistered',
			card: CARD,
		});
	});

	test('does not ask while the card is not finished, and then does not look at the device', async () => {
		const getSubscription = vi.spyOn(browser.pushManager, 'getSubscription');

		await expect(findQuestion(['name', 'photo'])).resolves.toBeNull();
		expect(getSubscription).not.toHaveBeenCalled();
	});

	test('does not ask on a device that gets notifications', async () => {
		browser.subscription = makeSubscription('https://push.example/current', BUILD_KEY.bytes);
		database.endpoints.add('https://push.example/current');

		await expect(findQuestion(['notifications'])).resolves.toBeNull();
	});

	test('does not ask again once this device answered', async () => {
		rememberPushAnswer();

		await expect(findQuestion(['notifications'])).resolves.toBeNull();
	});

	test('does not ask in a browser that can never get notifications, and asks on an iPhone that can become the app', async () => {
		openBrowserWithoutPush('Mozilla/5.0 (Windows NT 10.0) Firefox/150.0');

		await expect(findQuestion(['notifications'])).resolves.toBeNull();

		openBrowserWithoutPush('Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) Safari/604.1');

		await expect(findQuestion(['notifications'])).resolves.toEqual({
			device: 'home_screen',
			card: CARD,
		});
	});

	test('shows the page when the device does not load', async () => {
		vi.spyOn(browser.pushManager, 'getSubscription').mockRejectedValue(new Error('offline'));

		await expect(findQuestion(['notifications'])).resolves.toBeNull();
	});
});
