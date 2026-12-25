import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import TextWithContents from './TextWithContents';
import { textWithContentsEditor } from './TextWithContents.editor';

const meta: Meta<typeof TextWithContents> = {
	title: 'ContentBlocks/Tekst/TextWithContents',
	component: TextWithContents,
	parameters: {
		layout: 'fullscreen',
	},
};

export default meta;

type Story = StoryObj<typeof TextWithContents>;

export const Default: Story = {
	args: textWithContentsEditor.startProps,
};
