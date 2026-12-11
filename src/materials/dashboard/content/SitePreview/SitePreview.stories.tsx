// Storybook stories for SitePreview: the frame with a page of the site in it, laid out for a phone (Default). Storybook
// does not serve the site's preview page (/voorbeeld/), so the frame shows the story of the site's frame instead: the
// menu bar, one block and the footer. That page does not listen to the blocks the editor sends, so the story shows the
// frame, its size and its zoom, not the blocks of a page.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import SitePreview from './SitePreview';

// A page Storybook serves in place of /voorbeeld/: the story of SiteFrame, on its own, as the frame of a story is.
export const SITE_PREVIEW_SRC = 'iframe.html?id=structures-siteframe--default&viewMode=story';

const meta: Meta<typeof SitePreview> = {
	title: 'Dashboard/Content/SitePreview',
	component: SitePreview,
	excludeStories: ['SITE_PREVIEW_SRC'],
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'The site inside the dashboard, as it will be: the preview page of the site in a frame, laid out at the width of a computer, a tablet or a phone and shrunk to fit. A computer has no height of its own and fills the space its page gives it, so the story shows a phone.',
			},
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
