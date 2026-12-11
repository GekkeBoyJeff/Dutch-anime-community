// Storybook stories for BannerField: the banner of a team card that is stored and shown on Het team, with "Weghalen",
// the drop area for a new one and the switch (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { demoImage } from '@/materials/basics/Media/Media.stories';

import BannerField from './BannerField';

const meta: Meta<typeof BannerField> = {
	title: 'Dashboard/Me/BannerField',
	component: BannerField,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'The banner of your team card on "Jij › Gegevens", for everyone in the team: the banner as it stands with "Weghalen", the drop area for a new one, and the switch that shows it on Het team instead of the gold lines of your rank. Without a banner only the drop area shows and the switch is off; the page saves the banner.',
			},
		},
	},
	args: {
		banner: {
			path: '1/banner.webp',
			previewUrl: demoImage.src,
		},
		isShown: true,
		onBannerChange: fn(),
		onShownChange: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof BannerField>;

export const Default: Story = {};
