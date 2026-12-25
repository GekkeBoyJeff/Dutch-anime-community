import WarnStatus from './WarnStatus';

const meta = {
	title: 'Dashboard/WarnStatus',
	component: WarnStatus,
};

export default meta;

export const Default = {
	args: {
		status: '1 gele warn',
		tone: 'yellow',
		yellow: 1,
		red: 0,
	},
};

export const OneRed = {
	args: {
		status: '1 rode warn',
		tone: 'red',
		yellow: 0,
		red: 1,
	},
};

export const Banned = {
	args: {
		status: 'Gebannen',
		tone: 'red',
		yellow: 0,
		red: 3,
	},
};
