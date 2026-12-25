import { CON_TODAY, TODAY_DAY } from '@/modules/events/eventsStoryData';

import ConDayNumbers from './ConDayNumbers';

const meta = {
	title: 'Dashboard/Start/ConDayNumbers',
	component: ConDayNumbers,
	args: {
		edition: CON_TODAY,
		today: TODAY_DAY,
		scans: {
			scanned: 96,
			firstTime: 23,
		},
		isPhone: false,
		now: new Date(),
	},
};

export default meta;

export const Default = {};
