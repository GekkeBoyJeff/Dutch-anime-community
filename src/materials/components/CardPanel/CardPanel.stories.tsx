import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import CardPanel from './CardPanel';

const meta: Meta<typeof CardPanel> = {
	title: 'Components/CardPanel',
	component: CardPanel,
	parameters: {
		docs: {
			description: {
				component:
					'Your own card on the account page: tilt it, turn it around to the QR code for the stand, or open it on the full screen.',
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
			cardToken: 'dac-demo-7f3k9q2m',
			size: {
				default: 'm',
				desktop: 'l',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof CardPanel>;

export const Default: Story = {};
