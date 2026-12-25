import QuestionChat from './QuestionChat';
import { questionChatEditor } from './QuestionChat.editor';

const meta = {
	title: 'ContentBlocks/Lijsten/QuestionChat',
	component: QuestionChat,
	parameters: {
		layout: 'fullscreen',
	},
};

export default meta;

export const Default = {
	args: questionChatEditor.startProps,
};
