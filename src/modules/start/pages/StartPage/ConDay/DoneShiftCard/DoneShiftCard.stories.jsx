import { CON_TODAY, DONE_DAY, NIGHT_CON, TWO_DAY_CON } from '@/modules/events/eventsStoryData';

import DoneShiftCard from './DoneShiftCard';

const meta = {
	title: 'Dashboard/Start/DoneShiftCard',
	component: DoneShiftCard,
	parameters: {
		dashboard: true,
		column: 5,
	},
	args: {
		edition: CON_TODAY,
		today: DONE_DAY,
		hasNextDay: false,
	},
};

export default meta;

export const Default = {};

export const Night = {
	args: {
		edition: NIGHT_CON,
		hasNextDay: true,
	},
};

export const Nothing = {
	args: {
		edition: TWO_DAY_CON,
		hasNextDay: true,
	},
};
