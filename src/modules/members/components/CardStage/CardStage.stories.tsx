import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import CardStage from './CardStage';

const meta: Meta<typeof CardStage> = {
	title: 'Components/CardStage',
	component: CardStage,
	parameters: {
		docs: {
			description: {
				component:
					'A member card at its own size on a surface in the colour of its rank, with light and gold lines behind it. Use it wherever a card is shown; a card never sits scaled down in a white panel.',
			},
		},
	},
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
