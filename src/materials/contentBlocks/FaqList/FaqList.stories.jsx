import FaqList from './FaqList';
import { faqListEditor } from './FaqList.editor';

const meta = {
	title: 'ContentBlocks/Lijsten/FaqList',
	component: FaqList,
	parameters: {
		layout: 'fullscreen',
	},
};

export default meta;

export const Default = {
	args: faqListEditor.startProps,
};
