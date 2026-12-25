import PageHeader from './PageHeader';
import { pageHeaderEditor } from './PageHeader.editor';

const meta = {
	title: 'ContentBlocks/Koppen/PageHeader',
	component: PageHeader,
	parameters: {
		layout: 'fullscreen',
	},
};

export default meta;

export const Default = {
	args: pageHeaderEditor.startProps,
};
