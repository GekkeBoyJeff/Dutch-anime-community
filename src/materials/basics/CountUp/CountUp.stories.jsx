import { formatPercent } from '@/lib/calculatePercent';
import { formatEuros } from '@/lib/formatEuros';

import CountUp from './CountUp';

const meta = {
	title: 'Basics/CountUp',
	component: CountUp,
};

export default meta;

export const Default = {
	args: {
		value: 4512,
	},
};

export const Euros = {
	args: {
		value: 132000,
		format: formatEuros,
	},
};

export const Percent = {
	args: {
		value: 92,
		format: formatPercent,
	},
};
