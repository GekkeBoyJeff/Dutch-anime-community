// What: what someone chose to give on "Steun DAC" in cents, and the tier that gives: the chosen tier, or with an amount of
// their own the highest tier it reaches (€ 8 gives Kaikei); nothing below the smallest.
// Why: the picker writes the amount on its button, and the page gives the card its edge and the tiles their check, so all
// of them count it here.
// Use: const tier = getGivenTier(choice); const cents = getGivenCents(choice);

import type { SupporterTier } from '@/modules/money/lib/supporterTiers';
import { SUPPORTER_TIERS } from '@/modules/money/lib/supporterTiers';

// The choice in the picker: one of the tiers, or an amount of your own.
export type AmountChoice = {
	// The chosen tier, or 'own' for an amount of your own.
	option: SupporterTier['id'] | 'own';
	// Your own amount as it was typed, with a comma or a point: '7,50'. Empty until you type.
	ownAmount: string;
};

// The choice when the page opens, and when someone closes the field without an amount: Kaikei, the middle tier.
export const START_CHOICE: AmountChoice = {
	option: 'kaikei',
	ownAmount: '',
};

// The smallest amount Ko-fi takes, in cents.
export const MINIMUM_CENTS = 100;

// The amount in cents; 0 while nothing that reads as an amount is typed.
export const getGivenCents = ({ option, ownAmount }: AmountChoice): number => {
	const tier = SUPPORTER_TIERS.find((item) => item.id === option);

	if (tier) {
		return tier.fromCents;
	}

	const euros = Number(ownAmount.replace(',', '.'));

	return Number.isFinite(euros) ? Math.round(euros * 100) : 0;
};

export const getGivenTier = (choice: AmountChoice): SupporterTier | undefined => {
	const cents = getGivenCents(choice);

	// The tiers run from small to large, so the last one the amount reaches wins.
	return SUPPORTER_TIERS.findLast((tier) => cents >= tier.fromCents);
};
