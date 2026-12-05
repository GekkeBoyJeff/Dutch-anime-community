// Storybook stories for Chat: a chat window as on Discord, with a question and Amelia's answer, and Amelia peeking over
// its top edge. The colorset switch of Storybook shows it on every set.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Chat from './Chat';

const meta: Meta<typeof Chat> = {
	title: 'Components/Chat',
	component: Chat,
	parameters: {
		docs: {
			description: {
				component: 'A chat window as on Discord: the channel on top and the messages under it, where a bot answers one step in. The window takes the card colour of the set and the messages the set\'s own background. A picture can rest on its top edge.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof Chat>;

export const Default: Story = {
	args: {
		channel: 'welkom',
		items: [
			{
				name: 'Noor',
				time: '19:42',
				text: 'Kost het iets om lid te worden?',
			},
			{
				name: 'Amelia',
				avatar: { src: '/media/amelia-gluurt.webp' },
				time: '19:42',
				text: 'Nee, lid zijn is <strong>gratis</strong>. Wie wil, steunt DAC één keer, als het uitkomt.',
				isBot: true,
			},
		],
		media: {
			src: '/media/amelia-gluurt.webp',
			alt: '',
		},
	},
};
