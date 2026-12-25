import { CON_TODAY, OWN_SHIFT } from '@/modules/events/eventsStoryData';

import ShiftCard from './ShiftCard';

const meta = {
	title: 'Dashboard/Start/ShiftCard',
	component: ShiftCard,
	parameters: {
		dashboard: true,
		column: 5,
	},
	args: {
		edition: CON_TODAY,
		shift: OWN_SHIFT,
		label: 'Nu op de stand · nog 29 minuten',
		text: 'Stand B12 · ingang staff Noord',
	},
};

export default meta;

export const Default = {};

export const Done = {
	args: {
		label: 'Je shift zit erop · dank je!',
		text: 'Zaterdag · Stand B12',
		isDone: true,
	},
};
