import NumberedList from './NumberedList';
import { numberedListEditor } from './NumberedList.editor';

const meta = {
	title: 'ContentBlocks/Lijsten/NumberedList',
	component: NumberedList,
	parameters: {
		layout: 'fullscreen',
	},
};

export default meta;

export const Default = {
	args: numberedListEditor.startProps,
};
