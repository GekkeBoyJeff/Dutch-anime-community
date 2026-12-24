import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Hint from './Hint';

const meta: Meta<typeof Hint> = {
	title: 'Dashboard/Hint',
	component: Hint,
};

export default meta;

type Story = StoryObj<typeof Hint>;

export const Default: Story = {
	args: {
		text: 'Naam, Discord-naam en rang komen uit Discord.',
		icon: 'discord',
	},
};
