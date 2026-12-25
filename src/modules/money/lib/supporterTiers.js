// What: the three supporter tiers, the total each starts at and what it gives, and the address of DAC's page on Ko-fi.
// Why: the member card, "Jij › Supporter" and "Steun DAC" all show them, so each name, amount and perk is written once.
// The amounts are those of private.tier_for_total() in the database, which counts all someone ever gave: change both.
// Use: SUPPORTER_TIERS.find((tier) => tier.id === card.tier)?.name; <Button url={KOFI_URL} />

import type { Enums } from '@/types/database.types';

// One supporter tier: its key as the database stores it, its name, the total in cents it starts at, and the metal of its
// edge on the card, as a sentence needs it ("een gouden rand").
export type SupporterTier = {
	id: Enums<'supporter_tier'>;
	name: string;
	fromCents: number;
	edge: string;
};

// How "Steun DAC" shows a perk: a tile with a picture of it, its own title and one sentence.
export type SupporterReward = {
	picture: 'colours' | 'voice' | 'command' | 'roles';
	title: string;
	text: string;
	// Another way to get it, beside the tier's name ("of boost"). Defaults to none.
	otherWay?: string;
};

// One thing a supporter gets, and the lowest tier that gets it.
export type SupporterPerk = {
	text: string;
	fromTier: SupporterTier;
	// The member's name on the Thank you wall, which they switch on or off themselves. Defaults to false.
	isThankYouWall?: boolean;
	// How "Steun DAC" shows it. Defaults to none: only "Jij › Supporter" names it.
	reward?: SupporterReward;
};

const SHATEI: SupporterTier = {
	id: 'shatei',
	name: 'Shatei',
	fromCents: 500,
	edge: 'zilveren',
};

const KAIKEI: SupporterTier = {
	id: 'kaikei',
	name: 'Kaikei',
	fromCents: 750,
	edge: 'gouden',
};

const KYOUDAI: SupporterTier = {
	id: 'kyoudai',
	name: 'Kyoudai',
	fromCents: 1250,
	edge: 'opalen',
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
				reward: {
					picture: 'colours',
					title: '35 extra kleurtjes',
					text: 'Kleur je naam in de server, met een emote ernaast.',
				},
			},
			{
				text: 'Eigen voicekanalen (VoiceMaster)',
				fromTier: KAIKEI,
				reward: {
					picture: 'voice',
					title: 'VoiceMaster',
					text: 'Maak zelf voice chats aan, met een eigen naam.',
				},
			},
			{
				text: 'Eigen command voor Amelia',
				fromTier: KYOUDAI,
				reward: {
					picture: 'command',
					title: 'Een eigen commando',
					text: 'Een commando in de server dat alleen van jou is.',
				},
			},
			{
				text: 'Premium-rollen die glimmen',
				fromTier: KYOUDAI,
				reward: {
					picture: 'roles',
					title: 'Premium-rollen',
					text: 'Kies je favoriete rol. Ze glimmen en bewegen.',
					otherWay: 'of boost',
				},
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

// What "Steun DAC" shows as tiles, each with the lowest tier that gets it, in the order of the perks.
export const SUPPORTER_REWARDS: { reward: SupporterReward; tier: SupporterTier }[] = SUPPORTER_PERKS
	.flatMap((group) => group.items)
	.flatMap((perk) => (perk.reward
		? [{
			reward: perk.reward,
			tier: perk.fromTier,
		}]
		: []));

// DAC's page on Ko-fi, where a member gives.
export const KOFI_URL = 'https://ko-fi.com/dutchanimecommunity';
