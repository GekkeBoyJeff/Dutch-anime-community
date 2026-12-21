// Storybook stories for the PageHeader block: Default is the head of an info page in words, NextCon the strip with the next
// con that stands under the head on a photo of "Op de con".

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import PageHeader from './PageHeader';
import { pageHeaderEditor } from './PageHeader.editor';

const meta: Meta<typeof PageHeader> = {
	title: 'ContentBlocks/Koppen/PageHeader',
	component: PageHeader,
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: 'The head of an info page in words: the word from the menu, a title of one sentence and an intro. On Op de con the next con stands in a card under it; without a title only that card stands there, as a strip under the head on a photo above it.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof PageHeader>;

export const Default: Story = {
	args: pageHeaderEditor.startProps,
};

export const NextCon: Story = {
	args: {
		nextCon: {
			day: '21',
			month: 'nov',
			title: 'Volgende: Dutch Comic Con winter',
			sub: 'Za 21 en zo 22 november · Jaarbeurs Utrecht',
			tags: [
				'Fan Village, hal 7',
				'DAC Meet za 15:00',
			],
			action: {
				value: 'Ik ga ook',
				url: '/events/dutch-comic-con-winter/',
				icon: 'arrow-up-right',
			},
		},
	},
};
