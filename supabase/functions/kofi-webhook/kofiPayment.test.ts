// Tests for the schema of Ko-fi's payment (kofiPayment.schema.js), with the package and version the function loads:
// every form of a payment that kofi-webhook stores fits it, so does every form index.ts or the database refuses itself,
// and it refuses only a form the function cannot read.

import { validate } from 'jsonschema';
import { describe, expect, it } from 'vitest';

import { kofiPaymentSchema } from './kofiPayment.schema.js';

// A donation in every name Ko-fi's webhook page lists.
const PAYMENT = {
	verification_token: 'test-token',
	message_id: '3a1fac0c-f960-4506-a60e-824979a74e74',
	timestamp: '2026-12-24T10:15:00Z',
	type: 'Donation',
	is_public: true,
	from_name: 'Een donateur',
	message: 'Voor de volgende meet!',
	amount: '7.50',
	url: 'https://ko-fi.com/Home/CoffeeShop?txid=0',
	email: 'donateur@example.org',
	currency: 'EUR',
	is_subscription_payment: false,
	is_first_subscription_payment: false,
	kofi_transaction_id: '00000000-1111-2222-3333-444444444444',
	shop_items: null,
	tier_name: null,
	shipping: null,
	discord_username: null,
	discord_userid: null,
};

// The donation with these names changed, or left out where a name holds undefined.
const changePayment = (changes: Record<string, unknown>) => JSON.parse(JSON.stringify({ ...PAYMENT, ...changes }));

const fits = (payment: unknown): boolean => validate(payment, kofiPaymentSchema).valid;

// Forms the function stores.
const STORED: [string, Record<string, unknown>][] = [
	['a donation', {}],
	['a shop order', { type: 'Shop Order', shop_items: [{ direct_link_code: '1a2b3c4d5e', quantity: 1 }] }],
	['a first subscription payment', { type: 'Subscription', is_subscription_payment: true, is_first_subscription_payment: true, tier_name: 'Lid' }],
	['no type', { type: undefined }],
	['type null', { type: null }],
	['type a list', { type: ['Shop Order'] }],
	['an id that is a number', { kofi_transaction_id: 1001 }],
	['an id that is true', { kofi_transaction_id: true }],
	['an id that is a list', { kofi_transaction_id: ['id'] }],
	['an id that is an object', { kofi_transaction_id: { id: 1 } }],
	['a name that is a list', { from_name: ['Een', 'donateur'] }],
	['an amount that is a number', { amount: 7.5 }],
	['an amount that is true', { amount: true }],
	['an amount that is a list of one', { amount: ['7.50'] }],
	['a timestamp that is a number', { timestamp: 1766570100000 }],
	['a timestamp that is true', { timestamp: true }],
	['a timestamp that is a list of one', { timestamp: ['2026-12-24T10:15:00Z'] }],
];

// Forms that index.ts refuses with bad_request, or the database refuses: they fit the schema and get that answer.
const REFUSED_AFTER_THE_SCHEMA: [string, Record<string, unknown>][] = [
	['no id', { kofi_transaction_id: undefined }],
	['no name', { from_name: undefined }],
	['no amount', { amount: undefined }],
	['no timestamp', { timestamp: undefined }],
	['an empty id', { kofi_transaction_id: '' }],
	['an empty name', { from_name: '' }],
	['an amount with a comma', { amount: '7,50' }],
	['an amount of 0', { amount: '0' }],
	['an amount that is an object', { amount: { value: '7.50' } }],
	['an amount that is null', { amount: null }],
	['a timestamp no date reads (the database refuses "Invalid Date")', { timestamp: 'gisteren' }],
	['an empty type (the database refuses an empty description)', { type: '' }],
];

// Forms the function cannot read, which end with nothing stored without the schema too: the function stops on a name
// or a type it cannot cut, the database refuses a timestamp that gives no day, and index.ts refuses a timestamp that is
// null. The schema refuses them with bad_request.
const REFUSED_BY_THE_SCHEMA: [string, Record<string, unknown>][] = [
	['a name that is a number (the function stops)', { from_name: 42 }],
	['a name that is true (the function stops)', { from_name: true }],
	['a name that is an object (the function stops)', { from_name: { first: 'Een' } }],
	['a type that is a number (the function stops)', { type: 3 }],
	['a type that is false (the function stops)', { type: false }],
	['a type that is an object (the function stops)', { type: { name: 'Shop Order' } }],
	['a timestamp that is an object (the database refuses "Invalid Date")', { timestamp: { at: '2026-12-24' } }],
	['a timestamp that is null (index.ts refuses it too)', { timestamp: null }],
];

describe('kofiPaymentSchema', () => {
	it.each(STORED)('lets through %s, which the function stores', (_form, changes) => {
		expect(fits(changePayment(changes))).toBe(true);
	});

	it.each(REFUSED_AFTER_THE_SCHEMA)('lets through %s, which the function refuses itself', (_form, changes) => {
		expect(fits(changePayment(changes))).toBe(true);
	});

	it.each(REFUSED_BY_THE_SCHEMA)('refuses %s', (_form, changes) => {
		expect(fits(changePayment(changes))).toBe(false);
	});
});
