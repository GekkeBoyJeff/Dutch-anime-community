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
