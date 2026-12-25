import { COLORSETS } from './colorsets';
import Section from './Section';

const meta = {
	title: 'Basics/Section',
	component: Section,
	args: {
		size: 'm',
		children: 'Spelletjesavonden, watch parties en samen naar de con.',
	},
	argTypes: {
		size: {
			control: 'inline-radio',
			options: ['s', 'm', 'l'],
		},
		colorset: {
			control: 'select',
			options: [undefined, ...COLORSETS],
		},
	},
};

export default meta;

export const Default = {};

