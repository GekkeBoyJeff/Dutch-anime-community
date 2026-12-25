import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import type { OwnCard } from '@/modules/me/data/ownCard';

import OwnStatus from './OwnStatus';

const OWN_CARD: OwnCard = {
	name: 'Name Surname',
	discordHandle: 'namesurname',
	memberSince: 'Januari 2024',
	cardPhoto: 'discord',
	card: {
		rank: 'member',
		rankLabel: 'Lid',
		name: 'Name Surname',
		handle: '@namesurname',
		favoriteAnime: 'Frieren: Beyond Journey’s End',
		visits: 3,
	},
	standing: { yellow: 0, red: 0, isBanned: false },
	countingWarns: [],
	support: { totalCents: 0, mayBeOnThankYouWall: false },
	isOnThankYouWall: false,
	answeredSteps: [],
};

const meta: Meta<typeof OwnStatus> = {
	title: 'Dashboard/Me/OwnStatus',
	component: OwnStatus,
	args: {
		ownCard: OWN_CARD,
	},
};

export default meta;

type Story = StoryObj<typeof OwnStatus>;

export const Default: Story = {};

export const Warned: Story = {
	args: {
		ownCard: {
			...OWN_CARD,
			standing: { yellow: 1, red: 0, isBanned: false },
			countingWarns: [
				{
					colour: 'yellow',
					reason: 'Spoilers zonder spoilertag',
					createdAt: '2026-11-10T21:45:00Z',
					countsUntil: '2027-02-10T21:45:00Z',
					isCombined: false,
				},
			],
		},
	},
};

export const Banned: Story = {
	args: {
		ownCard: {
			...OWN_CARD,
			standing: { yellow: 0, red: 0, isBanned: true },
			ban: { since: '2026-12-01T19:00:00Z', reason: 'Spam in meerdere kanalen' },
		},
	},
};
