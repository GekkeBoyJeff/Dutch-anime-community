// Storybook stories for the PhotoCardGrid block: the words at the bottom of the photos (Default, as a new block starts
// in the page editor) and at the top, with an arrow (TextOnTop).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import PhotoCardGrid from './PhotoCardGrid';
import { photoCardGridEditor } from './PhotoCardGrid.editor';

const meta: Meta<typeof PhotoCardGrid> = {
	title: 'ContentBlocks/Kaarten/PhotoCardGrid',
	component: PhotoCardGrid,
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: 'A head above tall photo cards with a small line and a title on each photo, four in a row on a desktop; a tablet and a phone scroll through them sideways. Facts and buttons under the photos when it has them.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof PhotoCardGrid>;

export const Default: Story = {
	args: photoCardGridEditor.startProps,
};

export const TextOnTop: Story = {
	args: {
		heading: {
			label: 'Wat we doen',
			title: 'Online en in het echt.',
			intro: 'Kies waar je zin in hebt, en neem gerust iemand mee.',
		},
		isTextOnTop: true,
		items: [
			{
				line: 'Elke week op Discord.',
				title: 'Watchparty’s',
				url: '/community/',
				placeholder: 'online',
			},
			{
				line: 'Spelletjes, bios, tekenen.',
				title: 'Meetups',
				url: '/agenda/',
				media: {
					src: '/media/spelletjesmiddag.webp',
					alt: '',
				},
			},
			{
				line: 'Nooit alleen naar een con.',
				title: 'Samen naar cons',
				url: '/op-de-con/',
				media: {
					src: '/media/dcc-2024-groep.webp',
					alt: '',
					crop: '50% 0%',
				},
			},
			{
				line: 'Even bijkomen op de con.',
				title: 'De DAC-stand',
				url: '/op-de-con/',
				media: {
					src: '/media/dac-stand.webp',
					alt: '',
				},
			},
		],
	},
};
