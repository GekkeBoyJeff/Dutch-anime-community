import { getStepsLeft } from '@/modules/me/lib/cardSteps';

import CardStepsLeft from './CardStepsLeft';

const meta = {
	title: 'Dashboard/Me/CardStepsLeft',
	component: CardStepsLeft,
	args: {
		items: getStepsLeft(false, ['name', 'photo']),
		count: 4,
	},
};

export default meta;

export const Default = {};
