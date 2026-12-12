import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import ShareCard from './ShareCard';

const meta: Meta<typeof ShareCard> = {
	title: 'Components/ShareCard',
	component: ShareCard,
	parameters: {
		layout: 'centered',
		docs: { description: { component: 'The image a shared link shows for a page, event or post without a photo of its own. The build draws it into a PNG of 1200 × 630; here it shows at that size.' } },
	},
};

export default meta;

type Story = StoryObj<typeof ShareCard>;

export const Default: Story = {
	args: {
		title: 'Samen naar Dutch Comic Con winter',
		label: 'Con',
		logoUrl: '/media/dac-logo-white.svg',
		mascotUrl: '/media/amelia-zwaait-640.webp',
	},
};

export const Page: Story = {
	args: {
		title: 'Over DAC',
		logoUrl: '/media/dac-logo-white.svg',
		mascotUrl: '/media/amelia-zwaait-640.webp',
	},
};
