import Rating from './Rating';

const meta = {
	title: 'Basics/Rating',
	component: Rating,
};

export default meta;

export const Default = {
	args: {
		value: 4,
		ariaLabel: '4 van 5 sterren',
	},
};

export const Full = {
	args: {
		value: 5,
		ariaLabel: '5 van 5 sterren',
	},
};

export const Half = {
	args: {
		value: 4.5,
		ariaLabel: '4,5 van 5 sterren',
	},
};

export const CustomMax = {
	args: {
		value: 7,
		max: 10,
		ariaLabel: '7 van 10',
	},
};
