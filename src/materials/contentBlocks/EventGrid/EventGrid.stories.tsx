// Storybook stories for the EventGrid block. Default shows the editor's startProps with example events in place of
// what loadEventGrid reads from Supabase.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import EventGrid from './EventGrid';
import { eventGridEditor } from './EventGrid.editor';

const meta: Meta<typeof EventGrid> = {
	title: 'ContentBlocks/Agenda en nieuws/EventGrid',
	component: EventGrid,
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: 'The next few events under the page of one event: three event cards in a row on a desktop, the first two on a tablet, all of them stacked on a phone.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof EventGrid>;

export const Default: Story = {
	args: {
		...eventGridEditor.startProps,
		items: [
			{
				title: 'Dutch Comic Con',
				dateLabel: '21 november',
				weekdayLabel: 'zaterdag',
				text: 'De DAC-stand staat in de Fan Village. Zaterdag om 15:00 is de DAC Meet, de grote groepsfoto.',
				timeLabel: 'Za en zo, hele dag',
				placeLabel: 'Jaarbeurs Utrecht',
				tag: 'Eigen conticket',
				media: {
					src: '/media/dac-stand.webp',
					alt: '',
				},
				hostLabel: 'Het standteam',
				hostAvatarUrl: '/media/dac-logo.svg',
				url: '/agenda/',
				calendarUrl: '/agenda/',
			},
			{
				title: 'Samen naar de bios',
				dateLabel: '6 december',
				weekdayLabel: 'zaterdag',
				text: 'Een anime-film op het grote scherm, daarna nog wat drinken in de stad.',
				timeLabel: '19:30',
				placeLabel: 'Leiden',
				tag: 'Eigen kaartje',
				media: {
					src: '/media/hmia-2024-groep.webp',
					alt: '',
				},
				hostLabel: 'Name Surname organiseert',
				hostAvatarUrl: '/media/demo-avatar.jpg',
				url: '/agenda/',
				calendarUrl: '/agenda/',
			},
			{
				title: 'Kerst-watchparty',
				dateLabel: '19 december',
				weekdayLabel: 'vrijdag',
				text: 'Drie kerstafleveringen, samen kijken en kletsen in de chat.',
				timeLabel: '20:00',
				placeLabel: 'Discord, #cinema',
				tag: 'Gratis',
				placeholder: 'online',
				hostLabel: 'Name Surname organiseert',
				hostAvatarUrl: '/media/demo-avatar.jpg',
				url: '/agenda/',
				calendarUrl: '/agenda/',
			},
		],
	},
};
