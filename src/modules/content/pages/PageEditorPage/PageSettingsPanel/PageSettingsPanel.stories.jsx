import { http, HttpResponse } from 'msw/http';
import { fn } from 'storybook/test';

import { HOME_NAVIGATION, MEDIA, PAGE_SETTINGS } from '@/modules/content/contentStoryData';

import PageSettingsPanel from './PageSettingsPanel';

const meta = {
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
		takenPaths: ['/', '/help-mee', '/huisregels'],
		navItems: HOME_NAVIGATION.items,
		liveSince: 'Live sinds 20 november',
		onChange: fn(),
		onOpenVersions: fn(),
	},
};

export default meta;

export const Default = {};
