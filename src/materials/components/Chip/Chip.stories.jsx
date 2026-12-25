import { fn } from 'storybook/test';

import Chip from './Chip';

const meta = {
	title: 'Components/Chip',
	component: Chip,
};

export default meta;

export const Default = {
	args: {
		avatar: { src: '/media/demo-avatar.jpg' },
		value: 'Name',
	},
};

export const Removable = {
	args: {
		...Default.args,
		onRemove: fn(),
	},
};

export const Address = {
	args: {
		avatar: { name: 'Second Member' },
		value: 'Second Member',
		sub: 'second@example.com',
		onRemove: fn(),
	},
};

export const Filter = {
	args: {
		value: 'Alleen nieuw',
		tone: 'dark',
		onRemove: fn(),
	},
};

export const Question = {
	args: {
		mark: {
			value: 2,
			tone: 'yellow',
			shape: 'square',
		},
		value: 'Hoe vond je de stand?',
		sub: 'is 4 of 5',
		tone: 'dark',
		onRemove: fn(),
	},
};

export const Off = {
	args: {
		value: 'Third Member',
		isOff: true,
	},
};
