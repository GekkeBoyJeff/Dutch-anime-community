import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import PhotoCard from './PhotoCard';

const meta: Meta<typeof PhotoCard> = {
	title: 'Components/PhotoCard',
	component: PhotoCard,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'A tall photo with a small line and a title on it, for what happens at the stand, past meetups, where we stood and what DAC does. With a url the whole card is the link. With `isTextOnTop` the words sit at the top, the title with an arrow. Without a photo the placeholder shows, with dark words.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof PhotoCard>;

export const Default: Story = {
	args: {
		title: 'Spelletjesmiddag',
		line: 'Za 25 oktober · Den Haag',
		media: {
			src: '/media/demo-photo.jpg',
			alt: '',
		},
		url: '/agenda',
	},
};

export const TextOnTop: Story = {
	args: {
		title: 'Meetups',
		line: 'Spelletjes, bios, tekenen.',
		media: {
			src: '/media/demo-photo.jpg',
			alt: '',
		},
		url: '/agenda',
		isTextOnTop: true,
	},
};

export const WithoutPhoto: Story = {
	args: {
		title: 'R.E.P.O-gamenight',
		line: 'Vrijdag 4 december · Discord',
		placeholder: 'sage',
		url: '/agenda',
	},
};
