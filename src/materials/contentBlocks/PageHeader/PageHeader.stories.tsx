// Storybook stories for the PageHeader block: Default is the head of an info page in words.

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
				component: 'The head of an info page in words, on white: the word from the menu, a title of one sentence and an intro, as on Contact and Privacy. A head with a photo is the Hero block.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof PageHeader>;

export const Default: Story = {
	args: pageHeaderEditor.startProps,
};
