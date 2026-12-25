import { CON_TODAY, OWN_SHIFT } from '@/modules/events/eventsStoryData';

import NextShiftCard from './NextShiftCard';

const meta = {
	title: 'Dashboard/Start/NextShiftCard',
	component: NextShiftCard,
	args: {
		upcoming: {
			edition: CON_TODAY,
			shift: OWN_SHIFT,
		},
		now: new Date(),
	},
};

export default meta;

export const Default = {};

export const AtConvention = {
	args: {
		upcoming: {
			edition: {
				...CON_TODAY,
				settings: {
					...CON_TODAY.settings,
					convention_id: 1,
				},
			},
			shift: OWN_SHIFT,
		},
	},
};
