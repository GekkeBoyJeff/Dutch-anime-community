import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import GoldLines from './GoldLines';

const meta: Meta<typeof GoldLines> = {
	title: 'Basics/GoldLines',
	component: GoldLines,
	parameters: {
		// The lines stand behind what another part holds; here that part is empty.
		stage: true,
	},
};

export default meta;

type Story = StoryObj<typeof GoldLines>;

export const Default: Story = {};

export const Stage: Story = {
	args: {
		variant: 'stage',
	},
};

export const Splash: Story = {
	args: {
		variant: 'splash',
	},
};

export const Print: Story = {
	args: {
		variant: 'print',
	},
};
