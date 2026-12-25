import { fn } from 'storybook/test';

import { NEWS_POST, SITE_PREVIEW_SRC } from '@/modules/content/contentStoryData';

import PreviewScreen from './PreviewScreen';

const meta = {
	title: 'Dashboard/Content/PreviewScreen',
	component: PreviewScreen,
	parameters: {
		docs: {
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

export const Default = {};
