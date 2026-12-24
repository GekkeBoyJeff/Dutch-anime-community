import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import type { EventRowsItem } from '@/modules/events/components/EventRows/EventRows';

import EventListBlock from './EventListBlock';
import { eventListBlockEditor } from './EventListBlock.editor';

const meta: Meta<typeof EventListBlock> = {
	title: 'ContentBlocks/Agenda en nieuws/EventListBlock',
	component: EventListBlock,
	parameters: {
		layout: 'fullscreen',
	},
};

export default meta;

type Story = StoryObj<typeof EventListBlock>;

const MOVIE: EventRowsItem = {
	kind: 'meetup',
	day: '6',
	weekday: 'Zo',
	month: 'December',
	shortMonth: 'dec',
	year: '2026',
	time: '19:30',
	title: 'Samen naar de bios',
	place: 'Kinepolis Leiden',
	media: {
		src: '/media/dcc-2024-groep.webp',
		alt: '',
	},
	url: '/events/samen-naar-de-bios/',
};

const DRAWING: EventRowsItem = {
	kind: 'meetup',
	day: '13',
	weekday: 'Zo',
	month: 'December',
	shortMonth: 'dec',
	year: '2026',
	time: '14:00',
	title: 'Tekenmiddag',
	place: 'Bibliotheek Neude, Utrecht',
	placeholder: 'clay',
	url: '/events/tekenmiddag/',
};

const WATCHPARTY: EventRowsItem = {
	kind: 'online',
	day: '19',
	weekday: 'Za',
	month: 'December',
	shortMonth: 'dec',
	year: '2026',
	time: '20:00',
	title: 'Kerst-watchparty',
	place: 'Discord, #cinema',
	placeholder: 'dusk',
	url: '/events/kerst-watchparty/',
};

export const Default: Story = {
	args: {
		...eventListBlockEditor.startProps,
		items: [
			MOVIE,
			DRAWING,
			WATCHPARTY,
		],
	},
};
