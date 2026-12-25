import GoldLines from './GoldLines';

const meta = {
	title: 'Basics/GoldLines',
	component: GoldLines,
	parameters: {
		// The lines stand behind what another part holds; here that part is empty.
		stage: true,
	},
};

export default meta;

export const Default = {};

export const Stage = {
	args: {
		variant: 'stage',
	},
};

export const Splash = {
	args: {
		variant: 'splash',
	},
};

export const Print = {
	args: {
		variant: 'print',
	},
};
