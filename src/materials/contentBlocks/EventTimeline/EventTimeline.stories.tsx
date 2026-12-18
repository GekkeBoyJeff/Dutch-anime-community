// Storybook stories for the EventTimeline block. Default shows the editor's startProps with example events in place of
// what loadEventTimeline reads from Supabase.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import EventTimeline from './EventTimeline';
import { eventTimelineEditor } from './EventTimeline.editor';

const meta: Meta<typeof EventTimeline> = {
	title: 'ContentBlocks/Agenda en nieuws/EventTimeline',
	component: EventTimeline,
	parameters: {
		layout: 'fullscreen',
		// Nobody has signed up yet for the events shown.
		msw: [
			http.post('*/rest/v1/rpc/who_goes', () => HttpResponse.json([])),
		],
		docs: {
			description: {
				component: 'What is coming: per month the days on a gold dotted line, each with a card that says what, when, where and what it costs, the photo as a tilted print. The next one is larger, and filters above the list show one kind at a time.',
			},
		},
	},
	args: {
		items: [
			{
				kind: 'meetup',
				day: '6',
				weekday: 'Zo',
				month: 'December',
				shortMonth: 'dec',
				year: '2026',
				time: '19:30',
				title: 'Samen naar de bios',
				place: 'Kinepolis Leiden',
				cost: 'Eigen kaartje',
				countdown: 'over 7 dagen',
				media: {
					src: '/media/dcc-2024-groep.webp',
					alt: '',
				},
				url: '/events/samen-naar-de-bios/',
			},
			{
				kind: 'meetup',
				day: '13',
				weekday: 'Zo',
				month: 'December',
				shortMonth: 'dec',
				year: '2026',
				time: '14:00',
				title: 'Tekenmiddag',
				place: 'Bibliotheek Neude, Utrecht',
				cost: 'Gratis',
				placesLeft: 4,
				placeholder: 'creative',
				url: '/events/tekenmiddag/',
			},
			{
				kind: 'online',
				day: '19',
				weekday: 'Za',
				month: 'December',
				shortMonth: 'dec',
				year: '2026',
				time: '20:00',
				title: 'Kerst-watchparty',
				place: 'Discord, #cinema',
				cost: 'Gratis',
				placeholder: 'online',
				url: '/events/kerst-watchparty/',
			},
			{
				kind: 'con',
				day: '29',
				weekday: 'Vr–zo',
				month: 'Januari',
				shortMonth: 'jan',
				year: '2027',
				time: 'hele dag',
				title: 'Heroes Made in Asia',
				place: 'Evenementenhal Gorinchem',
				cost: 'Eigen conticket',
				media: {
					src: '/media/hmia-2024-groep.webp',
					alt: '',
				},
				url: '/events/heroes-made-in-asia/',
			},
		],
	},
};

export default meta;

type Story = StoryObj<typeof EventTimeline>;

export const Default: Story = {
	args: eventTimelineEditor.startProps,
};
