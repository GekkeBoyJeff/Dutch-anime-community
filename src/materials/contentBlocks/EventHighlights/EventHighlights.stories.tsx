// Storybook stories for the EventHighlights block. Default shows the editor's startProps with three example events in
// place of what loadEventHighlights reads from Supabase; the other stories show how the block changes with what is
// planned.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import type { EventRowsItem } from '@/materials/components/EventRows/EventRows';

import EventHighlights from './EventHighlights';
import { eventHighlightsEditor } from './EventHighlights.editor';

const meta: Meta<typeof EventHighlights> = {
	title: 'ContentBlocks/Agenda en nieuws/EventHighlights',
	component: EventHighlights,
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

type Story = StoryObj<typeof EventHighlights>;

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
		...eventHighlightsEditor.startProps,
		items: [
			MOVIE,
			DRAWING,
			WATCHPARTY,
		],
	},
};

export const NewMonth: Story = {
	args: {
		...eventHighlightsEditor.startProps,
		items: [
			{
				...WATCHPARTY,
				day: '18',
				weekday: 'Vr',
			},
			{
				...DRAWING,
				day: '10',
				weekday: 'Zo',
				month: 'Januari',
				shortMonth: 'jan',
				year: '2027',
			},
			{
				...MOVIE,
				day: '23',
				weekday: 'Za',
				month: 'Januari',
				shortMonth: 'jan',
				year: '2027',
			},
		],
	},
};

export const FewerThanThree: Story = {
	args: {
		...eventHighlightsEditor.startProps,
		items: [
			{
				...WATCHPARTY,
				day: '18',
				weekday: 'Vr',
			},
		],
	},
};

export const NothingPlanned: Story = {
	args: eventHighlightsEditor.startProps,
};
