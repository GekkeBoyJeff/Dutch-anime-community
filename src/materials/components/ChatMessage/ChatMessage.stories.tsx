// Storybook stories for ChatMessage: one message as on Discord, from a member and from Amelia, the bot.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import ChatMessage from './ChatMessage';

const meta: Meta<typeof ChatMessage> = {
	title: 'Components/ChatMessage',
	component: ChatMessage,
	parameters: {
		docs: {
			description: {
				component: 'One message as on Discord: the face of who wrote it, the name and the time, and the text with a word in bold. A bot carries the small tag "Bot" beside its name. The face shows the letters of the name without a photo.',
			},
		},
	},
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

export const FromTheBot: Story = {
	args: {
		name: 'Amelia',
		avatar: { src: '/media/amelia-gluurt.webp' },
		time: '19:42',
		text: 'Nee, lid zijn is <strong>gratis</strong>. Wie wil, steunt DAC één keer, als het uitkomt.',
		isBot: true,
	},
};
