import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';
import { fn } from 'storybook/test';

import type { NavLink } from '@/materials/structures/Navigation/Navigation';
import { HOME_NAVIGATION } from '@/modules/content/components/BlockList/BlockList.stories';
import { PAGE_SETTINGS } from '@/modules/content/contentStoryData';
import { MEDIA } from '@/modules/content/pages/MediaPage/MediaPage.stories';
import { PAGES } from '@/modules/content/pages/SitePagesPage/SitePagesPage.stories';

import PageSettingsPanel from './PageSettingsPanel';

const meta: Meta<typeof PageSettingsPanel> = {
	title: 'Dashboard/Content/PageSettingsPanel',
	component: PageSettingsPanel,
	parameters: {
		dashboard: true,
		column: 4,
		msw: [
			http.get('*/rest/v1/media', () => HttpResponse.json(MEDIA)),
		],
		docs: {
			story: {
				inline: false,
				height: '56rem',
			},
		},
	},
	args: {
		settings: PAGE_SETTINGS,
		canEdit: true,
		// The other pages of the list.
		takenPaths: PAGES.filter((page) => page.path !== PAGE_SETTINGS.path).map((page) => page.path),
		navItems: HOME_NAVIGATION.items as NavLink[],
		liveSince: 'Live sinds 20 november',
		onChange: fn(),
		onOpenVersions: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof PageSettingsPanel>;

export const Default: Story = {};
