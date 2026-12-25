import RoundClock from './RoundClock';

const meta = {
	title: 'Dashboard/Pictionary/RoundClock',
	component: RoundClock,
	parameters: {
		fullScreenTool: true,
		column: 6,
	},
	args: {
		clock: {
			seconds: 72,
			left: 0.8,
			isEnding: false,
		},
	},
};

export default meta;

export const Default = {};

export const NoLimit = {
	args: {
		clock: {
			seconds: 125,
			isEnding: false,
		},
	},
};
