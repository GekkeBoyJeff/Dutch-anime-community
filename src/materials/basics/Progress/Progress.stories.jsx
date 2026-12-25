import Progress from './Progress';

const meta = {
	title: 'Basics/Progress',
	component: Progress,
	argTypes: {
		value: { control: {
			type: 'range',
			min: 0,
			max: 100,
			step: 1,
		} },
	},
};

export default meta;

export const Default = {
	args: {
		value: 60,
		ariaLabel: 'Upload progress',
	},
};

// Nobody can say how far it is.
export const Running = {
	args: {
		ariaLabel: 'Inloggen',
	},
};
