import MediaGrid from './MediaGrid';
import { mediaGridEditor } from './MediaGrid.editor';

const meta = {
	title: 'ContentBlocks/Kaarten/MediaGrid',
	component: MediaGrid,
	parameters: {
		layout: 'fullscreen',
	},
};

export default meta;

export const Default = {
	args: mediaGridEditor.startProps,
};
