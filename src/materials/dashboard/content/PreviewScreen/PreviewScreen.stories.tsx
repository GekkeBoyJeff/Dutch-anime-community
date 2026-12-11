// Storybook stories for PreviewScreen: "Voorbeeld" of a post over the whole screen, on a computer, a tablet and a phone
// side by side, with "Publiceren" beside "Terug naar bewerken" (Default). Storybook does not serve the site's preview
// page, so the three frames show the story of the site's frame instead (see SitePreview's stories); a narrow window
// shows the phone only.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { NEWS_POST } from '@/materials/dashboard/content/PostPage/PostPage.stories';
import { SITE_PREVIEW_SRC } from '@/materials/dashboard/content/SitePreview/SitePreview.stories';

import PreviewScreen from './PreviewScreen';

const meta: Meta<typeof PreviewScreen> = {
	title: 'Dashboard/Content/PreviewScreen',
	component: PreviewScreen,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: '"Voorbeeld": a post or a survey as it will be on the site, over the whole screen, before anything is live, on a computer, a tablet and a phone side by side. A bar on top says so and leads back to the editor or on to the next step.',
			},
			story: {
				inline: false,
				height: '44rem',
			},
		},
	},
	args: {
		src: SITE_PREVIEW_SRC,
		title: NEWS_POST.title,
		action: {
			value: 'Publiceren',
			variant: 'secondary',
			onClick: fn(),
		},
		onClose: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof PreviewScreen>;

export const Default: Story = {};
