// Tests for buildClaimSteps: the steps of a claim for every status, as Geld and as the claimant see them. A wrong step
// tells a member something untrue about their own money, such as how a claim was paid.

import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import type { ClaimRow } from '@/modules/money/data/claims';
import type { MoneyPerson } from '@/modules/money/data/moneyPeople';
import { buildClaimSteps } from '@/modules/money/lib/buildClaimSteps';

const TREASURER_ID = 1;
const CLAIMANT_ID = 2;

const PEOPLE = new Map<number, MoneyPerson>([
	[TREASURER_ID, {
		name: 'Treasurer Surname',
		handle: 'treasurer',
	}],
	[CLAIMANT_ID, {
		name: 'Claimant Surname',
		handle: 'claimant',
	}],
]);

// An open claim of the claimant, with an account number.
const OPEN: ClaimRow = {
	id: 7,
	member_id: CLAIMANT_ID,
	event_id: null,
	description: 'Treinkaartje',
	amount_cents: 1840,
	receipt_date: '2026-12-01',
	receipt_path: '2/bon.pdf',
	iban: 'NL91ABNA0417164300',
	account_holder: 'N. Surname',
	status: 'open',
	submitted_at: '2026-12-01T10:00:00Z',
	decided_by: null,
	decided_at: null,
	rejection_reason: null,
	rejection_message: null,
	paid_by: null,
	paid_at: null,
	paid_in_cash: null,
};

const APPROVED: ClaimRow = {
	...OPEN,
	status: 'approved',
	decided_by: TREASURER_ID,
	decided_at: '2026-12-02T09:30:00Z',
};

const REJECTED: ClaimRow = {
	...OPEN,
	status: 'rejected',
	decided_by: TREASURER_ID,
	decided_at: '2026-12-02T09:30:00Z',
	rejection_reason: 'De bon is niet leesbaar',
	rejection_message: 'Kun je een scherpere foto sturen?',
};

// Paid to its account number, which the claim still holds.
const PAID: ClaimRow = {
	...APPROVED,
	status: 'paid',
	paid_by: TREASURER_ID,
	paid_at: '2026-12-03T15:00:00Z',
	paid_in_cash: false,
};

const AS_TREASURER = {
	kind: 'money',
	memberId: TREASURER_ID,
} as const;

const AS_CLAIMANT = {
	kind: 'own',
	treasurerName: 'Treasurer',
} as const;

const SUBMITTED_FOR_MONEY = {
	key: 'submitted',
	title: 'Ingediend',
	sub: '1 dec, 11:00 · Claimant',
	tone: 'green',
	icon: 'check',
};

const SUBMITTED_FOR_OWN = {
	...SUBMITTED_FOR_MONEY,
	sub: '1 dec, 11:00',
};

const APPROVED_FOR_MONEY = {
	key: 'approved',
	title: 'Goedgekeurd',
	sub: '2 dec, 10:30 · Treasurer',
	tone: 'green',
	icon: 'check',
};

const APPROVED_FOR_OWN = {
	...APPROVED_FOR_MONEY,
	title: 'Goedgekeurd door Treasurer',
	sub: '2 dec',
};

const PAID_STEP = {
	key: 'paid',
	title: 'Betaald',
	tone: 'green',
	icon: 'euro',
};

// The clock stands still on 10 December 2026, so "1 dec, 11:00" is not "Gisteren" on another day.
beforeEach(() => {
	vi.useFakeTimers({ toFake: ['Date'] });
	vi.setSystemTime(new Date('2026-12-10T12:00:00Z'));
});

afterEach(() => {
	vi.useRealTimers();
});

describe('an open claim', () => {
	test('waits for Geld, as Geld sees it', () => {
		expect(buildClaimSteps(OPEN, PEOPLE, AS_TREASURER)).toEqual([
			SUBMITTED_FOR_MONEY,
			{
				key: 'waiting',
				title: 'Wacht op jou',
				tone: 'yellow',
				icon: 'clock',
			},
			{
				key: 'to-pay',
				title: 'Betalen',
				icon: 'euro',
			},
		]);
	});

	test('waits for someone else of Geld when it is the viewer\'s own', () => {
		expect(buildClaimSteps(OPEN, PEOPLE, {
			kind: 'money',
			memberId: CLAIMANT_ID,
		})[1]?.title).toBe('Wacht op een ander van Geld');
	});

	test('waits for the treasurer, as the claimant sees it', () => {
		expect(buildClaimSteps(OPEN, PEOPLE, AS_CLAIMANT)).toEqual([
			SUBMITTED_FOR_OWN,
			{
				key: 'waiting',
				title: 'Treasurer kijkt ernaar',
				sub: 'Meestal binnen 3 dagen',
				tone: 'yellow',
				icon: 'clock',
			},
			{
				key: 'to-pay',
				title: 'Betalen',
				icon: 'euro',
			},
		]);
	});

	test('names the treasurer by role when their name did not come', () => {
		expect(buildClaimSteps(OPEN, PEOPLE, { kind: 'own' })[1]?.title).toBe('De penningmeester kijkt ernaar');
	});
});

describe('an approved claim', () => {
	test('waits to be paid, and Geld reads that the claimant gets a notification', () => {
		expect(buildClaimSteps(APPROVED, PEOPLE, AS_TREASURER)).toEqual([
			SUBMITTED_FOR_MONEY,
			APPROVED_FOR_MONEY,
			{
				key: 'to-pay',
				title: 'Betalen',
				sub: 'Daarna krijgt Claimant een melding',
				icon: 'euro',
			},
		]);
	});

	test('says who approved it, as the claimant sees it', () => {
		expect(buildClaimSteps(APPROVED, PEOPLE, AS_CLAIMANT)).toEqual([
			SUBMITTED_FOR_OWN,
			APPROVED_FOR_OWN,
			{
				key: 'to-pay',
				title: 'Betalen',
				icon: 'euro',
			},
		]);
	});

	test('of a member who is gone, decided by a member who is gone, on the day it was submitted', () => {
		expect(buildClaimSteps({
			...APPROVED,
			member_id: null,
			decided_by: null,
			decided_at: null,
		}, PEOPLE, AS_TREASURER)).toEqual([
			{
				...SUBMITTED_FOR_MONEY,
				sub: '1 dec, 11:00 · Verwijderd lid',
			},
			{
				...APPROVED_FOR_MONEY,
				sub: '1 dec, 11:00 · Geld',
			},
			{
				key: 'to-pay',
				title: 'Betalen',
				sub: 'Daarna krijgt Verwijderd lid een melding',
				icon: 'euro',
			},
		]);
	});
});

describe('a rejected claim', () => {
	const rejectedStep = {
		key: 'rejected',
		title: 'Afgekeurd door Treasurer',
		sub: '“Kun je een scherpere foto sturen?”',
		tone: 'red',
		icon: 'close',
	};

	test('ends with the word of who rejected it, for Geld and for the claimant', () => {
		expect(buildClaimSteps(REJECTED, PEOPLE, AS_TREASURER)).toEqual([SUBMITTED_FOR_MONEY, rejectedStep]);
		expect(buildClaimSteps(REJECTED, PEOPLE, AS_CLAIMANT)).toEqual([SUBMITTED_FOR_OWN, rejectedStep]);
	});

	test('shows the reason when no word came with it', () => {
		expect(buildClaimSteps({
			...REJECTED,
			rejection_message: null,
		}, PEOPLE, AS_CLAIMANT)[1]?.sub).toBe('“De bon is niet leesbaar”');
	});
});

describe('a paid claim', () => {
	test('ends with the day it was paid, for Geld and for the claimant', () => {
		expect(buildClaimSteps(PAID, PEOPLE, AS_TREASURER)).toEqual([
			SUBMITTED_FOR_MONEY,
			APPROVED_FOR_MONEY,
			{
				...PAID_STEP,
				sub: '3 dec · op je rekening',
			},
		]);
		expect(buildClaimSteps(PAID, PEOPLE, AS_CLAIMANT)).toEqual([
			SUBMITTED_FOR_OWN,
			APPROVED_FOR_OWN,
			{
				...PAID_STEP,
				sub: '3 dec · op je rekening',
			},
		]);
	});

	// The nightly clean-up removes the account number of a paid claim; how it was paid stays.
	test('still says it was paid to the account once the account number is gone', () => {
		const cleanedUp = {
			...PAID,
			iban: null,
			account_holder: null,
		};

		expect(buildClaimSteps(cleanedUp, PEOPLE, AS_TREASURER)[2]).toEqual({
			...PAID_STEP,
			sub: '3 dec · op je rekening',
		});
		expect(buildClaimSteps(cleanedUp, PEOPLE, AS_CLAIMANT)[2]).toEqual({
			...PAID_STEP,
			sub: '3 dec · op je rekening',
		});
	});

	test('says it was paid in cash when it was', () => {
		const cash = {
			...PAID,
			iban: null,
			account_holder: null,
			paid_in_cash: true,
		};

		expect(buildClaimSteps(cash, PEOPLE, AS_TREASURER)[2]).toEqual({
			...PAID_STEP,
			sub: '3 dec · contant',
		});
		expect(buildClaimSteps(cash, PEOPLE, AS_CLAIMANT)[2]).toEqual({
			...PAID_STEP,
			sub: '3 dec · contant',
		});
	});
});
