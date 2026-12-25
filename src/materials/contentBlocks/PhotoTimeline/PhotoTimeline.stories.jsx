import PhotoTimeline from './PhotoTimeline';
import { photoTimelineEditor } from './PhotoTimeline.editor';

const meta = {
	title: 'ContentBlocks/Lijsten/PhotoTimeline',
	component: PhotoTimeline,
	parameters: {
		layout: 'fullscreen',
	},
};

export default meta;

export const Default = {
	args: photoTimelineEditor.startProps,
};
