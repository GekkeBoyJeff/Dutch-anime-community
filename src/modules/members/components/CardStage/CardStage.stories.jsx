import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import CardStage from './CardStage';

const meta: Meta<typeof CardStage> = {
	title: 'Components/CardStage',
	component: CardStage,
	args: {
		card: {
			rank: 'member',
			rankLabel: 'Lid',
			name: 'Name Surname',
			handle: '@name.surname',
			favoriteAnime: 'Frieren: Beyond Journey’s End',
			visits: 3,
			photoUrl: '/media/demo-avatar.jpg',
			size: 'm',
		},
	},
};

export default meta;

type Story = StoryObj<typeof CardStage>;

export const Default: Story = {};

export const Moderator: Story = {
	args: {
		card: {
			rank: 'head-yakuza',
			rankLabel: 'Hoofd yakuza',
			name: 'Name Surname',
			handle: '@name.surname',
			favoriteAnime: 'Fullmetal Alchemist: Brotherhood',
			visits: 31,
			photoUrl: '/media/demo-avatar.jpg',
			size: 'm',
		},
	},
};
