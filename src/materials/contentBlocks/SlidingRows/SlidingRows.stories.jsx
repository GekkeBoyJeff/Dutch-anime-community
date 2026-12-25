import SlidingRows from './SlidingRows';
import { slidingRowsEditor } from './SlidingRows.editor';

const meta = {
	title: 'ContentBlocks/Beeld/SlidingRows',
	component: SlidingRows,
	parameters: {
		layout: 'fullscreen',
	},
};

export default meta;

export const Default = {
	args: slidingRowsEditor.startProps,
};

export const WithLogos = {
	args: {
		...slidingRowsEditor.startProps,
		items: [
			{ name: 'Dutch Comic Con' },
			{
				name: 'Heroes Made in Asia',
				media: { src: '/media/demo-logo-heroes-made-in-asia.svg' },
			},
			{ name: 'Abunai!' },
			{
				name: 'AnimeCon',
				media: { src: '/media/demo-logo-animecon.svg' },
			},
			{
				name: 'Castlefest',
				media: { src: '/media/demo-logo-castlefest.svg' },
			},
			{ name: 'Elfia' },
			{ name: 'Fantasy Fest' },
		],
	},
};
