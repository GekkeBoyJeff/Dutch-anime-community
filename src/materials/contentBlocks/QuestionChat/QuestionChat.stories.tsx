import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import QuestionChat from './QuestionChat';
import { questionChatEditor } from './QuestionChat.editor';

const meta: Meta<typeof QuestionChat> = {
	title: 'ContentBlocks/Lijsten/QuestionChat',
	component: QuestionChat,
	parameters: {
		layout: 'fullscreen',
	},
};

export default meta;

type Story = StoryObj<typeof QuestionChat>;

export const Default: Story = {
	args: questionChatEditor.startProps,
};
