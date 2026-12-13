// What: the three supporter tiers with their names and the total they start at, what each tier gets in Discord and as
// recognition, and the address of DAC's page on Ko-fi.
// Why: the member card writes the tier's name and "Jij › Supporter" shows the tiers side by side, so each name, amount
// and perk is written once. The amounts are the same as private.tier_for_total() in the database, which decides a
// member's tier from all their Ko-fi donations ever: a change there is a change here.
// Use: SUPPORTER_TIERS.find((tier) => tier.id === card.tier)?.name; <Button url={KOFI_URL} />

import type { Enums } from '@/types/database.types';

// One supporter tier: its key as the database stores it, its name, and the total in cents it starts at.
type SupporterTier = {
	id: Enums<'supporter_tier'>;
	name: string;
	fromCents: number;
};

// One thing a supporter gets, and the lowest tier that gets it.
export type SupporterPerk = {
	text: string;
	fromTier: SupporterTier;
	// The member's name on the Thank you wall, which they switch on or off themselves. Defaults to false.
	isThankYouWall?: boolean;
};

const SHATEI: SupporterTier = {
	id: 'shatei',
	name: 'Shatei',
	fromCents: 500,
};

const KAIKEI: SupporterTier = {
	id: 'kaikei',
	name: 'Kaikei',
	fromCents: 750,
};

const KYOUDAI: SupporterTier = {
	id: 'kyoudai',
	name: 'Kyoudai',
	fromCents: 1250,
};

// The tiers from small to large. As a fixed list of three, so the first tier is always there.
export const SUPPORTER_TIERS = [SHATEI, KAIKEI, KYOUDAI] as const;

// What the tiers get, in two groups, in the order "Jij › Supporter" lists them.
export const SUPPORTER_PERKS: { title: string; items: SupporterPerk[] }[] = [
	{
		title: 'In Discord',
		items: [
			{
				text: 'Eigen rol, met naam en kleur',
				fromTier: SHATEI,
			},
			{
				text: '35 extra naamkleuren en een emote',
				fromTier: SHATEI,
			},
			{
				text: 'Eigen voicekanalen (VoiceMaster)',
				fromTier: KAIKEI,
			},
			{
				text: 'Eigen command voor Amelia',
				fromTier: KYOUDAI,
			},
		],
	},
	{
		title: 'Erkenning',
		items: [
			{
				text: 'Bericht bovenaan de server',
				fromTier: SHATEI,
			},
			{
				text: 'Je naam op de Thank you-muur, als je wilt',
				fromTier: SHATEI,
				isThankYouWall: true,
			},
			{
				text: 'Supportersrand op je kaart',
				fromTier: SHATEI,
			},
		],
	},
];

// DAC's page on Ko-fi, where a member gives.
export const KOFI_URL = 'https://ko-fi.com/dutchanimecommunity';
