import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Interactive from './Interactive';

const meta: Meta<typeof Interactive> = {
	title: 'Basics/Interactive',
	component: Interactive,
};

export default meta;

type Story = StoryObj<typeof Interactive>;

export const Default: Story = {
	args: {
		children: 'Word lid',
	},
};

