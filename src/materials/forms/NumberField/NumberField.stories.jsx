import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import NumberField from './NumberField';

const meta: Meta<typeof NumberField> = {
	title: 'Forms/NumberField',
	component: NumberField,
	args: {
		onValueChange: fn(),
	},
	parameters: {
		// Known: shown without the Field that gives it a label (label).
		a11y: { test: 'todo' },
	},
};

export default meta;

type Story = StoryObj<typeof NumberField>;

export const Default: Story = {
	args: {
		value: 4,
		min: 1,
		max: 50,
	},
};

// An amount in euros: typed, without the − and + buttons.
export const Money: Story = {
	args: {
		value: 18.4,
		min: 0,
		isMoney: true,
	},
};
