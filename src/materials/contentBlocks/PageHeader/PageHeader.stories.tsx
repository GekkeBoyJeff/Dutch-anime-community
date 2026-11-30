// Storybook stories for the PageHeader block: Default is a head with a photo, NextCon the head of "Op de con" with the
// next con in a card.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import PageHeader from './PageHeader';
import { pageHeaderEditor } from './PageHeader.editor';

const meta: Meta<typeof PageHeader> = {
	title: 'ContentBlocks/Koppen/PageHeader',
	component: PageHeader,
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: 'The head of an info page: the word from the menu, a title of one sentence and an intro under it, with the page\'s photo as wide as the grid in the same section, and on Op de con the next con in a card under the photo.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof PageHeader>;

export const Default: Story = {
	args: pageHeaderEditor.startProps,
};

export const NextCon: Story = {
	args: {
		heading: {
			label: 'Op de con',
			title: 'Kom langs op de con.',
			intro: 'Op Dutch Comic Con en Heroes Made in Asia staan we met een stand. Op Abunai! en AnimeCon doen we events in de zaal.',
		},
		media: {
			src: '/media/dcc-2024-groep.webp',
			alt: 'De DAC-stand op Dutch Comic Con',
			crop: '50% 0%',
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
