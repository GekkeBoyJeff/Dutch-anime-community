// Storybook stories for MenuFeatured: the highlighted block beside the pages of a menu, with a picture and with a row
// of faces.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import MenuFeatured from './MenuFeatured';

const meta: Meta<typeof MenuFeatured> = {
	title: 'Components/MenuFeatured',
	component: MenuFeatured,
	parameters: {
		column: 4,
		docs: {
			description: {
				component: 'The highlighted block beside the pages of a menu, in the site\'s menus on the desktop and in the second column of the menu on a tablet: a small picture or a row of faces, a caption, a title, one sentence and a link with an arrow.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof MenuFeatured>;

export const Default: Story = {
	args: {
		imageUrl: '/media/amelia-knuffel.webp',
		caption: 'Elke vrijdag · 20:00',
		title: 'Watchparty in #cinema',
		text: 'Drie afleveringen, samen kijken en kletsen in de chat.',
		action: {
			value: 'Naar de agenda',
			url: '/agenda',
		},
	},
};

export const Faces: Story = {
	args: {
		faces: [
			{
				src: '/media/demo-avatar.jpg',
			},
			{
			},
			{
				src: '/media/demo-avatar.jpg',
			},
			{
			},
			{
				src: '/media/demo-avatar.jpg',
			},
		],
		caption: 'Het team',
		title: 'Iedereen met een rol',
		text: 'Leiding, yakuza, standcrew en events. Allemaal vrijwilligers.',
		action: {
			value: 'Bekijk het team',
			url: '/over-dac',
		},
	},
};
