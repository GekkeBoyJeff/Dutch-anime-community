// Storybook stories for the TextWithContents block. Default shows it as a new block starts in the page editor (its
// startProps).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import TextWithContents from './TextWithContents';
import { textWithContentsEditor } from './TextWithContents.editor';

const meta: Meta<typeof TextWithContents> = {
	title: 'ContentBlocks/Tekst/TextWithContents',
	component: TextWithContents,
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: 'The page Privacy: the head and the text in one section, with the list of its parts beside it on a desktop (above it on a tablet and a phone). The part being read is marked in the list.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof TextWithContents>;

export const Default: Story = {
	args: textWithContentsEditor.startProps,
};
