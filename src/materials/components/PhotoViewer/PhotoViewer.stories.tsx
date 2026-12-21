import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import PhotoViewer from './PhotoViewer';

const meta: Meta<typeof PhotoViewer> = {
	title: 'Components/PhotoViewer',
	component: PhotoViewer,
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: 'A full-screen overlay that shows a set of photos one at a time, whole, with the previous and the next one beside how far you are ("2 / 3"). The arrow keys go through them; Escape, the backdrop or the close button closes it. The photo block (PhotoMosaic) opens it.',
			},
			// An open viewer covers the page, so each story gets its own frame on the docs page.
			story: {
				inline: false,
				iframeHeight: 640,
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof PhotoViewer>;

export const Default: Story = {
	args: {
		open: true,
		value: 1,
		items: [
			{
				src: '/media/dcc-winter-stand.webp',
				alt: 'De groep bij de stand op Dutch Comic Con winter',
			},
			{
				src: '/media/efteling-groep.webp',
				alt: 'De groep in de Efteling',
			},
			{
				src: '/media/picknick-groep.webp',
				alt: 'De groep bij de picknick in het Zuiderpark',
			},
		],
	},
};
