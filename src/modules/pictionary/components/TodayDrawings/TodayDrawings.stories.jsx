import { TODAY_DRAWINGS } from '@/modules/pictionary/pictionaryStoryData';

import TodayDrawings from './TodayDrawings';

const meta = {
	title: 'Dashboard/Pictionary/TodayDrawings',
	component: TodayDrawings,
	parameters: {
		column: 4,
	},
	args: {
		items: TODAY_DRAWINGS,
	},
};

export default meta;

export const Default = {};

export const Row = {
	args: {
		layout: 'row',
	},
	parameters: {
		column: 12,
	},
};
