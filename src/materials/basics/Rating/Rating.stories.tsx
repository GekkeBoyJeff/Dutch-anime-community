import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Rating from './Rating';

const meta: Meta<typeof Rating> = {
	title: 'Basics/Rating',
	component: Rating,
	parameters: {
		docs: { description: { component: 'A score as a row of stars out of `max`. Anything between two whole stars shows as a half star. Screen readers read one label instead of every star.' } },
	},
};

export default meta;

type Story = StoryObj<typeof Rating>;

export const Default: Story = {
	args: {
		value: 4,
		ariaLabel: '4 van 5 sterren',
	},
};

export const Full: Story = {
	args: {
		value: 5,
		ariaLabel: '5 van 5 sterren',
	},
};

export const Half: Story = {
	args: {
		value: 4.5,
		ariaLabel: '4,5 van 5 sterren',
	},
};

export const CustomMax: Story = {
	args: {
		value: 7,
		max: 10,
		ariaLabel: '7 van 10',
	},
};
