import { CON_TODAY, STAY_ASK, TODAY_DAY } from '@/modules/events/eventsStoryData';

import ShiftAskCard from './ShiftAskCard';

const meta = {
	title: 'Dashboard/Start/ShiftAskCard',
	component: ShiftAskCard,
	parameters: {
		dashboard: true,
		column: 5,
	},
	args: {
		edition: CON_TODAY,
		ask: STAY_ASK,
		// The last block of today, which is a person short.
		block: TODAY_DAY.blocks[2],
		day: TODAY_DAY,
	},
};

export default meta;

export const Default = {};

export const Apart = {
	args: {
		day: {
			...TODAY_DAY,
			blocks: TODAY_DAY.blocks.map((block) => ({
				...block,
				staffIds: block.staffIds.filter((staffId) => staffId !== 11),
			})),
		},
	},
};

export const Arranged = {
	args: {
		ask: {
			...STAY_ASK,
			filledBy: 12,
			filledAt: new Date(),
		},
	},
};
