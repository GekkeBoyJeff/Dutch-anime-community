import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Quote from './Quote';

const meta: Meta<typeof Quote> = {
	title: 'Dashboard/Quote',
	component: Quote,
};

export default meta;

type Story = StoryObj<typeof Quote>;

export const Default: Story = {
	args: {
		text: 'Mijn trein naar huis gaat om 15:30.',
	},
};
