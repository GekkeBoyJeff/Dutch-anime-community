import PictureSteps from './PictureSteps';
import { pictureStepsEditor } from './PictureSteps.editor';

const meta = {
	title: 'ContentBlocks/Lijsten/PictureSteps',
	component: PictureSteps,
	parameters: {
		layout: 'fullscreen',
	},
};

export default meta;

export const Default = {
	args: pictureStepsEditor.startProps,
};
