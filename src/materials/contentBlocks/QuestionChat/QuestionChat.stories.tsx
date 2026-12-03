// Storybook stories for the QuestionChat block. Default shows the editor's startProps; fewer questions, a long one, no
// note or no picture on the edge are tried in the controls.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import QuestionChat from './QuestionChat';
import { questionChatEditor } from './QuestionChat.editor';

const meta: Meta<typeof QuestionChat> = {
	title: 'ContentBlocks/Lijsten/QuestionChat',
	component: QuestionChat,
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: 'The questions new members ask, each answered by Amelia, the DAC bot, as a chat on Discord: beside the head on a desktop, under it on a tablet and a phone. Under the head a note on where to ask what is not answered; a picture of Amelia can peek over the top edge of the chat. On Paper (the colorset switch), the window is white and the messages paper.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof QuestionChat>;

export const Default: Story = {
	args: questionChatEditor.startProps,
};
