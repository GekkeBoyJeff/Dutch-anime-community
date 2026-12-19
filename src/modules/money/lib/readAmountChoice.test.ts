import { describe, expect, test } from 'vitest';

import { getGivenCents, getGivenTier } from '@/modules/money/lib/readAmountChoice';
import type { AmountChoice } from '@/modules/money/lib/readAmountChoice';

const own = (ownAmount: string): AmountChoice => ({
	option: 'own',
	ownAmount,
});

describe('the amount someone gives', () => {
	test('is the tier they chose, whatever they typed before', () => {
		expect(getGivenCents({
			option: 'kaikei',
			ownAmount: '20',
		})).toBe(750);
	});

	test('is their own amount, with a comma or a point', () => {
		expect(getGivenCents(own('7,5'))).toBe(750);
		expect(getGivenCents(own('12.95'))).toBe(1295);
	});

	test('is nothing while no amount is typed', () => {
		expect(getGivenCents(own(''))).toBe(0);
		expect(getGivenCents(own(','))).toBe(0);
	});
});

describe('the tier it gives', () => {
	test('is the highest one the amount reaches', () => {
		expect(getGivenTier(own('4,99'))).toBeUndefined();
		expect(getGivenTier(own('5'))?.id).toBe('shatei');
		expect(getGivenTier(own('12,49'))?.id).toBe('kaikei');
		expect(getGivenTier(own('12,50'))?.id).toBe('kyoudai');
	});
});
