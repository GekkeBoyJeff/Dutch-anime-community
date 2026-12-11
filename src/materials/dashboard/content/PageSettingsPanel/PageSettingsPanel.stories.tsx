// Storybook stories for PageSettingsPanel: the settings of the page "Over DAC" behind the gear of the editor, its title,
// address, current menu item, text for Google, share image, whether it is on the site, and the way to its versions
// (Default). "Kiezen" under "Deelbeeld" opens the media library, whose photos Mock Service Worker answers.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';
import { fn } from 'storybook/test';

import type { PageSettings } from '@/lib/content/pageVersion';
import { HOME_NAVIGATION } from '@/materials/dashboard/content/BlockList/BlockList.stories';
import { MEDIA } from '@/materials/dashboard/content/MediaPage/MediaPage.stories';
import { PAGES } from '@/materials/dashboard/content/SitePagesPage/SitePagesPage.stories';
import type { NavLink } from '@/materials/structures/Navigation/Navigation';

import PageSettingsPanel from './PageSettingsPanel';

// The settings of "Over DAC" as the editor keeps them, the same in its draft and in the versions that were live.
export const PAGE_SETTINGS: PageSettings = {
	title: 'Over DAC',
	path: '/over-dac',
	description: 'Wie DAC is en wat we doen, online en in het echt.',
	shareImagePath: '',
	isVisible: true,
	activeMenuUrl: '/over-dac',
};

const meta: Meta<typeof PageSettingsPanel> = {
	title: 'Dashboard/Content/PageSettingsPanel',
	component: PageSettingsPanel,
	excludeStories: ['PAGE_SETTINGS'],
	parameters: {
		layout: 'padded',
		dashboard: true,
		column: 4,
		msw: [
			http.get('*/rest/v1/media', () => HttpResponse.json(MEDIA)),
		],
		docs: {
			description: {
				component: 'The page itself, behind the gear in the editor\'s bar: its title, its address, which item of the menu bar is current on it, the text and picture for Google and a shared link, and whether it is on the site.',
			},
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
