import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import ChatMessage from './ChatMessage';

const meta: Meta<typeof ChatMessage> = {
	title: 'Components/ChatMessage',
	component: ChatMessage,
};

export default meta;

type Story = StoryObj<typeof ChatMessage>;

export const Default: Story = {
	args: {
		name: 'Noor',
		time: '19:42',
		text: 'Kost het iets om lid te worden?',
	},
};
