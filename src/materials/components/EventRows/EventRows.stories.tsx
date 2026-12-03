// Storybook stories for EventRows: the events of the agenda on a gold dotted line, the next one larger, and a later
// month in gold above the day of its first event.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import EventRows from './EventRows';

const meta: Meta<typeof EventRows> = {
	title: 'Components/EventRows',
	component: EventRows,
	parameters: {
		docs: {
			description: {
				component: 'A run of events on a gold dotted line, under the name of the month the first one falls in: per event the day large, a dot on the line, and a card with the kind and time, the name, the place, who goes and what it costs, and the photo as a tilted print. The next event is larger; a later month is written in gold above its first day.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof EventRows>;

export const Default: Story = {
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
				],
				cost: 'Eigen kaartje',
				isNext: true,
				countdown: 'over 3 dagen',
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
				cost: 'Gratis',
				placesLeft: 4,
				placeholder: 'clay',
				url: '/events/tekenmiddag/',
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
