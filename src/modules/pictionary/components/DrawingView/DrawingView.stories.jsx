import { STORY_DRAWING } from '@/modules/pictionary/pictionaryStoryData';

import DrawingView from './DrawingView';

const meta = {
	title: 'Dashboard/Pictionary/DrawingView',
	component: DrawingView,
	parameters: {
		fullScreenTool: true,
		docs: {
			story: {
				inline: false,
				height: '32rem',
			},
		},
	},
	args: {
		drawing: STORY_DRAWING,
	},
};

export default meta;

export const Default = {};
