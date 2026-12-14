// Storybook stories for PictionaryScreenPage: the "Publieksscherm" as it opens, with what to do and that Anime
// Pictionary is not connected (Default). Its other screens (the wait in full screen, the round with its clock, the
// answer) only show when the game in another window sends them over the browser's BroadcastChannel, so this page alone
// cannot reach them; PictionaryPublicScreen's stories show each of them.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { PICTIONARY_SCREEN_URL } from '@/lib/pictionary/buildPictionaryUrls';

import PictionaryScreenPage from './PictionaryScreenPage';

const meta: Meta<typeof PictionaryScreenPage> = {
	title: 'Dashboard/Pictionary/PictionaryScreenPage',
	component: PictionaryScreenPage,
	parameters: {
		layout: 'padded',
		fullScreenTool: true,
		nextjs: {
			navigation: {
				pathname: PICTIONARY_SCREEN_URL,
			},
		},
		docs: {
			description: {
				component: '"Publieksscherm": the second window of Anime Pictionary, which the host drags to the beamer. It shows the audience only what they may see: "Raad mee!" with today\'s drawings between rounds, the round\'s clock with the drawing as it is made, and the answer with DAC\'s stamp once the round ended; never the hints before that. The game in the other window tells it what to show, and the screen counts the clock itself.',
			},
			story: {
				inline: false,
				height: '40rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof PictionaryScreenPage>;

export const Default: Story = {};
