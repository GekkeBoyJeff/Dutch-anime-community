import { fn } from 'storybook/test';

import MediaTile from './MediaTile';

const meta = {
	title: 'Dashboard/Content/MediaTile',
	component: MediaTile,
	parameters: {
		column: 3,
	},
	args: {
		media: { src: '/media/spelletjesmiddag.webp' },
		name: 'spelletjesmiddag.webp',
		onClick: fn(),
	},
};

export default meta;

export const Default = {
	args: {
		sub: 'Animecon · 4 dec, 14:02',
	},
};

export const Chosen = {
	args: {
		isChosen: true,
	},
};
