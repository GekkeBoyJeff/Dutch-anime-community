import Column from './Column';

const meta = {
	title: 'Basics/Column',
	component: Column,
	parameters: {
		grid: true,
	},
	argTypes: {
		span: { control: 'object' },
		offset: { control: 'object' },
	},
};

export default meta;

export const Default = {
	args: {
		span: 6,
		offset: 3,
		children: 'span 6, offset 3',
	},
};

