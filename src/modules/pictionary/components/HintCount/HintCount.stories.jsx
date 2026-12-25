import HintCount from './HintCount';

const meta = {
	title: 'Dashboard/Pictionary/HintCount',
	component: HintCount,
	argTypes: {
		value: {
			control: {
				type: 'range',
				min: 0,
				max: 3,
			},
		},
	},
	args: {
		value: 1,
	},
};

export default meta;

export const Default = {};
