import { STORY_EVENT_NAME } from '@/modules/pictionary/pictionaryStoryData';

import RoundStamp from './RoundStamp';

const meta = {
	title: 'Dashboard/Pictionary/RoundStamp',
	component: RoundStamp,
	parameters: {
		fullScreenTool: true,
	},
	args: {
		eventName: STORY_EVENT_NAME,
		day: 'Zaterdag 7 maart 2099',
		size: 's',
	},
};

export default meta;

export const Default = {};

export const Large = {
	args: {
		size: 'l',
	},
};
