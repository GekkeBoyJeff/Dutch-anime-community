// Storybook stories for the EventListBlock block. Default shows the editor's startProps with three example events in
// place of what loadEventList reads from Supabase; empty the events in the controls to see the card for nothing
// planned.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import type { EventRowsItem } from '@/modules/events/components/EventRows/EventRows';

import EventListBlock from './EventListBlock';
import { eventListBlockEditor } from './EventListBlock.editor';

const meta: Meta<typeof EventListBlock> = {
	title: 'ContentBlocks/Agenda en nieuws/EventListBlock',
	component: EventListBlock,
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: 'The next three events as the rows of the agenda: beside the head on a desktop, under it on a tablet and a phone. The first event of a later month has its month in gold above its day. Fewer events make a shorter block; with nothing planned one card asks members to propose something on Discord.',
			},
		},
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
