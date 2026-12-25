import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import Chip from './Chip';

const meta: Meta<typeof Chip> = {
	title: 'Components/Chip',
	component: Chip,
};

export default meta;

type Story = StoryObj<typeof Chip>;

export const Default: Story = {
	args: {
		avatar: { src: '/media/demo-avatar.jpg' },
		value: 'Name',
	},
};

export const Removable: Story = {
	args: {
		...Default.args,
		onRemove: fn(),
	},
};

export const Address: Story = {
	args: {
		avatar: { name: 'Second Member' },
		value: 'Second Member',
		sub: 'second@example.com',
		onRemove: fn(),
	},
};

export const Filter: Story = {
	args: {
		value: 'Alleen nieuw',
		tone: 'dark',
		onRemove: fn(),
	},
};

export const Question: Story = {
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

export const Off: Story = {
	args: {
		value: 'Third Member',
		isOff: true,
	},
};
