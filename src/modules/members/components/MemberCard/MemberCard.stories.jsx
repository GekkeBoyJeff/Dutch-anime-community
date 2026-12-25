import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { MEMBER_CARD } from '@/modules/members/membersStoryData';

import MemberCard from './MemberCard';

const meta: Meta<typeof MemberCard> = {
	title: 'Components/MemberCard',
	component: MemberCard,
	parameters: {
		layout: 'centered',
	},
	args: MEMBER_CARD,
};

export default meta;

type Story = StoryObj<typeof MemberCard>;

export const Default: Story = {};

export const SizeM: Story = {
	args: {
		size: 'm',
	},
};

export const Moderator: Story = {
	args: {
		rank: 'yakuza',
		rankLabel: 'Yakuza',
		favoriteAnime: 'Mob Psycho 100',
		visits: 12,
	},
};

export const Supporter: Story = {
	args: {
		tier: 'kaikei',
	},
};

export const Interactive: Story = {
	args: {
		isInteractive: true,
		dragHint: 'Sleep om je kaart te draaien',
	},
};
