import CountBar from './CountBar';

const meta = {
	title: 'Dashboard/CountBar',
	component: CountBar,
	parameters: {
		column: 4,
	},
};

export default meta;

export const Default = {
	args: {
		label: 'Plekken bezet',
		value: 9,
		max: 12,
		ariaLabel: '9 van 12 plekken bezet',
	},
};
