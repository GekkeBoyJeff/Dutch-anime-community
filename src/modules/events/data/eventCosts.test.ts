// Tests for loadEventCosts (eventCosts.ts): the costs of an event still load when the connection of the request for its
// claims breaks once, because the Supabase client sends that request again only for a GET, and a load that fails after a
// save leaves the costs from before it on the "Kosten" tab without a word.

import { describe, expect, test, vi } from 'vitest';

import { loadEventCosts } from './eventCosts';

// Every request the Supabase client sends, and the fetch it sends them with: it answers each with no rows, but breaks
// the connection of the first request for the claims.
const network = vi.hoisted(() => {
	const requests: string[] = [];
	let isClaimsBroken = true;
	const answer = async (input: RequestInfo | URL, init?: RequestInit) => {
		const url = new URL(input instanceof Request ? input.url : input);

		requests.push(`${init?.method ?? 'GET'} ${url.pathname}`);

		if (url.pathname.endsWith('/rpc/event_claims') && isClaimsBroken) {
			isClaimsBroken = false;
			throw new TypeError('Failed to fetch');
		}

		return new Response('[]', {
			status: 200,
			headers: { 'Content-Type': 'application/json' },
		});
	};

	return {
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
		global: { fetch: network.answer },
	});

	return { getSupabase: () => client };
});

describe('the costs of an event', () => {
	test('load when the connection of the claims breaks once', async () => {
		await expect(loadEventCosts(14)).resolves.toEqual({
			costs: [],
			openClaims: [],
			people: new Map(),
			totalCents: 0,
		});
		expect(network.requests.filter((request) => request.endsWith('/rpc/event_claims'))).toEqual([
			'GET /rest/v1/rpc/event_claims',
			'GET /rest/v1/rpc/event_claims',
		]);
	});
});
