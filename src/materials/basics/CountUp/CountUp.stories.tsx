import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import CountUp from './CountUp';

const meta: Meta<typeof CountUp> = {
	title: 'Basics/CountUp',
	component: CountUp,
	parameters: {
		docs: { description: { component: 'A number that counts up from 0 once it scrolls into view, written the Dutch way. Without JavaScript, or with reduced motion switched on, it shows the final number straight away.' } },
	},
};

export default meta;

type Story = StoryObj<typeof CountUp>;

export const Default: Story = {
	args: {
		value: 4500,
		suffix: '+',
	},
};

export const LargeNumber: Story = {
	...Default,
	args: {
		value: 1250000,
	},
};

export const Decimals: Story = {
	...Default,
	args: {
		value: 4.8,
		decimals: 1,
		suffix: ' / 5',
	},
};
