// Tests for the schema of Amelia's messages (ameliaEvent.schema.js), with the package and version the function loads:
// every message the function handles fits, and every message it refuses with bad_request is refused, apart from a
// Discord ID without its 17 to 20 digits, which index.ts refuses itself.

import { validate } from 'jsonschema';
import { describe, expect, it } from 'vitest';

import { ameliaEventSchema } from './ameliaEvent.schema.js';

const DISCORD_ID = '100000000000000011';
const MEMBER = {
	discord_id: DISCORD_ID,
	name: 'Nieuw',
	handle: 'nieuw',
	in_server: true,
};

const fits = (message: unknown): boolean => validate(message, ameliaEventSchema).valid;

// Messages the function handles.
const TAKEN: [string, unknown][] = [
	['a member file', { type: 'members', members: [MEMBER] }],
	['an empty member file', { type: 'members', members: [] }],
	['a member with every name and one more', { type: 'members', members: [{ ...MEMBER, avatar_url: 'https://cdn.discordapp.com/a.png', joined_at: '2024-01-01T00:00:00Z', last_seen_at: '2026-12-24T00:00:00Z', nickname: 'extra' }] }],
	['a member whose photo is a number (stored as its text)', { type: 'members', members: [{ ...MEMBER, avatar_url: 7 }] }],
	['an unban', { type: 'unban', discord_id: DISCORD_ID }],
	['an unban with a name it does not read', { type: 'unban', discord_id: DISCORD_ID, reason: 'appeal' }],
	['a role change', { type: 'role_change', discord_id: DISCORD_ID, role_ids: ['200000000000000001'] }],
	['a role change with a role ID that is a number (it matches no rank role)', { type: 'role_change', discord_id: DISCORD_ID, role_ids: [200000000000000001] }],
];

// Messages the function refuses with bad_request.
const REFUSED: [string, unknown][] = [
	['a member whose ID is a number', { type: 'members', members: [{ ...MEMBER, discord_id: 100000000000000011 }] }],
	['a member that is null', { type: 'members', members: [null] }],
	['a member without in_server', { type: 'members', members: [{ discord_id: DISCORD_ID, name: 'Nieuw', handle: 'nieuw' }] }],
	['a member whose in_server is a text', { type: 'members', members: [{ ...MEMBER, in_server: 'true' }] }],
	['a member file that is not a list', { type: 'members', members: MEMBER }],
	['an unban without an ID', { type: 'unban' }],
	['a role change whose roles are not a list', { type: 'role_change', discord_id: DISCORD_ID, role_ids: '200000000000000001' }],
	['another type', { type: 'kick', discord_id: DISCORD_ID }],
	['no type', { discord_id: DISCORD_ID }],
	['a list', [{ type: 'unban', discord_id: DISCORD_ID }]],
	['null', null],
];

// Messages with an ID that has not 17 to 20 digits: the schema says only that it is a text, so these fit it, and
// index.ts refuses them with bad_request (isDiscordId).
const REFUSED_BY_ITS_DIGITS: [string, unknown][] = [
	['a member whose ID is too short', { type: 'members', members: [{ ...MEMBER, discord_id: '12345' }] }],
	['an unban whose ID is too short', { type: 'unban', discord_id: '12345' }],
	['a role change whose ID is too short', { type: 'role_change', discord_id: '12345', role_ids: [] }],
];

describe('ameliaEventSchema', () => {
	it.each(TAKEN)('lets through %s', (_message, message) => {
		expect(fits(message)).toBe(true);
	});

	it.each(REFUSED)('refuses %s', (_message, message) => {
		expect(fits(message)).toBe(false);
	});

	it.each(REFUSED_BY_ITS_DIGITS)('lets through %s, which index.ts refuses', (_message, message) => {
		expect(fits(message)).toBe(true);
	});
});
