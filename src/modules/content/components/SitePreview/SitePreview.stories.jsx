import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { SITE_PREVIEW_SRC } from '@/modules/content/contentStoryData';

import SitePreview from './SitePreview';

const meta: Meta<typeof SitePreview> = {
	title: 'Dashboard/Content/SitePreview',
	component: SitePreview,
	parameters: {
		docs: {
			story: {
				inline: false,
				height: '56rem',
			},
		},
	},
	args: {
		src: SITE_PREVIEW_SRC,
		title: 'Voorbeeld van Over DAC',
		device: 'phone',
	},
};

export default meta;

type Story = StoryObj<typeof SitePreview>;

export const Default: Story = {};
