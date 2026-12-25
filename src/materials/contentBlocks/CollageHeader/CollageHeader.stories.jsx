import CollageHeader from './CollageHeader';
import { collageHeaderEditor } from './CollageHeader.editor';

const meta = {
	title: 'ContentBlocks/Koppen/CollageHeader',
	component: CollageHeader,
	parameters: {
		layout: 'fullscreen',
	},
};

export default meta;

export const Default = {
	args: collageHeaderEditor.startProps,
};
