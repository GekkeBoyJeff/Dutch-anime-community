// Storybook stories for the Hero block: Default as a new block starts in the page editor (its startProps), the head of
// Home with key figures; WithoutFigures the head of an info page; WithAction that of "Word lid" with its button;
// WithNextCon that of "Op de con" with the next con in the photo (under it on a phone); and WithoutPhoto on its colour.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Hero from './Hero';
import { heroEditor } from './Hero.editor';

const meta: Meta<typeof Hero> = {
	title: 'ContentBlocks/Koppen/Hero',
	component: Hero,
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: 'The opening section of a page: the photo fills it and the words stand on it at the bottom. With key figures (Home) the words stand in the bottom left under each other and the photo darkens from the left; without them the title is larger, the intro stands beside it and the photo darkens towards the bottom.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof Hero>;

export const Default: Story = {
	args: heroEditor.startProps,
};

export const WithoutFigures: Story = {
	args: {
		label: 'Community',
		title: 'Zo ziet een week bij DAC eruit.',
		intro: 'Elke week iets op Discord, een paar keer per maand in het echt. Je kiest zelf wat je doet.',
		media: {
			src: '/media/spelletjesmiddag.webp',
			alt: 'Leden van DAC samen op een meetup',
		},
	},
};

export const WithAction: Story = {
	args: {
		label: 'Word lid',
		title: 'Word lid. Het is gratis.',
		intro: 'Watchparty’s en gamenights op Discord, meetups door het hele land en samen naar de cons. Je hebt alleen een Discord-account nodig.',
		actions: [
			{
				value: 'Naar de Discord-server',
				variant: 'primary',
				url: 'https://discord.gg/example',
				icon: 'arrow-up-right',
			},
		],
		media: {
			src: '/media/dac-meetup.webp',
			alt: 'Leden van DAC op een meetup',
		},
	},
};

export const WithNextCon: Story = {
	args: {
		label: 'Op de con',
		title: 'Kom langs op de con.',
		intro: 'Op Dutch Comic Con en Heroes Made in Asia staan we met een stand.',
		media: {
			src: '/media/dcc-winter-stand.webp',
			alt: 'De groep bij de stand op Dutch Comic Con winter',
		},
		nextCon: {
			day: '21',
			month: 'nov',
			title: 'Volgende: Dutch Comic Con winter',
			sub: 'Za 21 en zo 22 november · Jaarbeurs Utrecht',
			tags: [
				'Fan Village, hal 7',
				'DAC Meet za 15:00',
			],
			action: {
				value: 'Ik ga ook',
				url: '/events/dutch-comic-con-winter/',
				icon: 'arrow-up-right',
			},
		},
	},
};

export const WithoutPhoto: Story = {
	args: {
		label: 'Help mee',
		title: 'Help mee, als er plek is.',
		intro: 'DAC draait op vrijwilligers. Soms zoeken we mensen voor de stand, events of de site.',
	},
};
