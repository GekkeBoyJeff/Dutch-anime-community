import { SITE_PREVIEW_SRC } from '@/modules/content/contentStoryData';

import SitePreview from './SitePreview';

const meta = {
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

export const Default = {};
