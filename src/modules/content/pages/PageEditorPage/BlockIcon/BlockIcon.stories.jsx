import { mediaTextEditor } from '@/materials/contentBlocks/MediaText/MediaText.editor';

import BlockIcon from './BlockIcon';

const meta = {
	title: 'Dashboard/Content/BlockIcon',
	component: BlockIcon,
	args: {
		definition: mediaTextEditor,
	},
};

export default meta;

export const Default = {};

export const PageItself = {
	args: {
		definition: undefined,
		icon: 'settings',
	},
};
