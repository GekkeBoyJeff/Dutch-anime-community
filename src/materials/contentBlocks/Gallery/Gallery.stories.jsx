import Gallery from './Gallery';
import { galleryEditor } from './Gallery.editor';

const meta = {
	title: 'ContentBlocks/Beeld/Gallery',
	component: Gallery,
	parameters: {
		layout: 'fullscreen',
	},
};

export default meta;

export const Default = {
	args: galleryEditor.startProps,
};
