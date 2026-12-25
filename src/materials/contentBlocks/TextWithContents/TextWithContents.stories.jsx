import TextWithContents from './TextWithContents';
import { textWithContentsEditor } from './TextWithContents.editor';

const meta = {
	title: 'ContentBlocks/Tekst/TextWithContents',
	component: TextWithContents,
	parameters: {
		layout: 'fullscreen',
	},
};

export default meta;

export const Default = {
	args: textWithContentsEditor.startProps,
};
