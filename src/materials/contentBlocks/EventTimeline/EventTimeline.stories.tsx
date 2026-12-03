// Storybook stories for the EventTimeline block. Default shows the editor's startProps with example events in place of
// what loadEventTimeline reads from Supabase.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import EventTimeline from './EventTimeline';
import { eventTimelineEditor } from './EventTimeline.editor';

const meta: Meta<typeof EventTimeline> = {
	title: 'ContentBlocks/Agenda en nieuws/EventTimeline',
	component: EventTimeline,
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: 'What is coming: per month the days on a gold dotted line, each with a card that says what, when, where, who goes and what it costs, the photo as a tilted print. The next one is larger, and filters above the list show one kind at a time.',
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
				going: 14,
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
				],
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
				going: 11,
				faces: [
					{
					},
					{
						src: '/media/demo-avatar.jpg',
					},
					{
					},
				],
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
				going: 38,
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
				going: 120,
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
