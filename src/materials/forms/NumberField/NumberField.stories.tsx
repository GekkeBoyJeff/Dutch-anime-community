import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import NumberField from './NumberField';

const meta: Meta<typeof NumberField> = {
	title: 'Forms/NumberField',
	component: NumberField,
	parameters: {
		// Known: shown without the Field that gives it a label (label).
		a11y: { test: 'todo' },
		docs: {
			description: {
				component:
					'A number input with − and + buttons, or an amount in euros. It shows the number the Dutch way, steps with the arrow keys and keeps the value between min and max. A Field around it gives the label, hint and error.',
			},
		},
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
