// Tests for findPartnershipToSave: when a post's save writes its paid partnership, because a save that writes it without
// cause removes a partnership a colleague set, and nobody is told.

import { describe, expect, test } from 'vitest';

import type { Tables } from '@/types/database.types';

import { findPartnershipToSave } from './posts';
import type { PartnershipDraft } from './posts';

const PAID: PartnershipDraft = {
	amountCents: 15000,
	liveUntil: '2027-01-31',
};

// A news post with a partner, or without one ("Van DAC").
const WITH_PARTNER = { is_with_partner: true } as Tables<'posts'>;
const WITHOUT_PARTNER = { is_with_partner: false } as Tables<'posts'>;

describe('the paid partnership a save writes', () => {
	test('is none when this editor did not change it, so a save of the title leaves it alone', () => {
		expect(findPartnershipToSave({
			post: WITH_PARTNER,
			partnership: { ...PAID },
		}, PAID)).toBeUndefined();
		expect(findPartnershipToSave({
			post: WITH_PARTNER,
			partnership: null,
		}, null)).toBeUndefined();
	});

	test('is the partnership when it was switched on, or its amount or last day changed', () => {
		expect(findPartnershipToSave({
			post: WITH_PARTNER,
			partnership: PAID,
		}, null)).toBe(PAID);

		const otherAmount = {
			...PAID,
			amountCents: 17550,
		};
		const otherDay = {
			...PAID,
			liveUntil: '2027-02-14',
		};

		expect(findPartnershipToSave({
			post: WITH_PARTNER,
			partnership: otherAmount,
		}, PAID)).toBe(otherAmount);
		expect(findPartnershipToSave({
			post: WITH_PARTNER,
			partnership: otherDay,
		}, PAID)).toBe(otherDay);
	});

	test('removes it when it was switched off', () => {
		expect(findPartnershipToSave({
			post: WITH_PARTNER,
			partnership: null,
		}, PAID)).toBeNull();
	});

	test('waits while it is half filled in', () => {
		expect(findPartnershipToSave({
			post: WITH_PARTNER,
			partnership: {
				amountCents: 0,
				liveUntil: '',
			},
		}, null)).toBeUndefined();
		expect(findPartnershipToSave({
			post: WITH_PARTNER,
			partnership: {
				amountCents: 15000,
				liveUntil: '',
			},
		}, PAID)).toBeUndefined();
	});

	test('is written again after a write of it failed, changed or not', () => {
		expect(findPartnershipToSave({
			post: WITH_PARTNER,
			partnership: PAID,
		}, 'unknown')).toBe(PAID);
		expect(findPartnershipToSave({
			post: WITH_PARTNER,
			partnership: null,
		}, 'unknown')).toBeNull();
	});

	test('removes it from a post saved without a partner, also when none was saved', () => {
		expect(findPartnershipToSave({
			post: WITHOUT_PARTNER,
			partnership: null,
		}, PAID)).toBeNull();
		expect(findPartnershipToSave({
			post: WITHOUT_PARTNER,
			partnership: null,
		}, null)).toBeNull();
	});
});
