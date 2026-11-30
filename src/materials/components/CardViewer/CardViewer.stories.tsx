import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import CardViewer from './CardViewer';

const meta: Meta<typeof CardViewer> = {
	title: 'Components/CardViewer',
	component: CardViewer,
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component:
					'A member card on the full screen, on the yellow background with the gold rays: tap the card to turn it to the QR code for the stand, or share its front with Delen. It opens from "Groot bekijken" beside a card on a stage.',
			},
			// The open view covers the page, so the story gets its own frame on the docs page.
			story: {
				inline: false,
				iframeHeight: 760,
			},
		},
	},
	args: {
		open: true,
		card: {
			rank: 'member',
			rankLabel: 'Lid',
			name: 'Name Surname',
			handle: '@name.surname',
			favoriteAnime: 'Frieren: Beyond Journey’s End',
			visits: 3,
			photoUrl: '/media/demo-avatar.jpg',
			cardToken: 'dac-demo-7f3k9q2m',
		},
	},
};

export default meta;

type Story = StoryObj<typeof CardViewer>;

export const Default: Story = {};
