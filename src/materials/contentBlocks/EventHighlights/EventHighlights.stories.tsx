// Storybook stories for the EventHighlights block. Default shows the editor's startProps with example events in place
// of what loadEventHighlights reads from Supabase.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import EventHighlights from './EventHighlights';
import { eventHighlightsEditor } from './EventHighlights.editor';

const meta: Meta<typeof EventHighlights> = {
	title: 'ContentBlocks/Agenda en nieuws/EventHighlights',
	component: EventHighlights,
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: 'What happens next: filters by kind of event, the next meetup large, the events after it as cards, the evenings that happen every week and a link to the whole agenda. A filter hides the events of the other kinds.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof EventHighlights>;

export const Default: Story = {
	args: {
		...eventHighlightsEditor.startProps,
		featured: {
			kind: 'meetup',
			title: 'Spelletjesmiddag',
			label: 'Eerstvolgende meetup',
			dateLabel: 'Zaterdag 29 november',
			text: 'Bordspellen, kaartspellen en de rest van de middag kletsen. Neem gerust een spel mee.',
			timeLabel: '13:00 – 18:00',
			placeLabel: 'Den Haag',
			media: {
				src: '/media/spelletjesmiddag.webp',
				alt: 'Leden kletsen en spelen tijdens een spelletjesmiddag',
			},
			signUpUrl: '/events/spelletjesmiddag/',
			url: '/events/spelletjesmiddag/',
		},
		items: [
			{
				kind: 'con',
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
				url: '/events/dutch-comic-con/',
				calendarUrl: '/events/dutch-comic-con/',
			},
			{
				kind: 'meetup',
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
					crop: '50% 0%',
				},
				hostLabel: 'Name Surname organiseert',
				hostAvatarUrl: '/media/demo-avatar.jpg',
				url: '/events/samen-naar-de-bios/',
				calendarUrl: '/events/samen-naar-de-bios/',
			},
			{
				kind: 'online',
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
				url: '/events/kerst-watchparty/',
				calendarUrl: '/events/kerst-watchparty/',
			},
		],
		weekly: [
			{
				title: 'Gamenight',
				sub: 'Elke woensdag · 20:30 · Discord',
				icon: 'gamepad',
				trailingIcon: 'arrow-right',
				url: '/agenda/',
			},
			{
				title: 'Watchparty',
				sub: 'Elke vrijdag · 20:00 · #cinema',
				icon: 'tv',
				trailingIcon: 'arrow-right',
				url: '/agenda/',
			},
			{
				title: 'Tekenuurtje',
				sub: 'Elke zondag · 15:00 · Discord',
				icon: 'brush',
				trailingIcon: 'arrow-right',
				url: '/agenda/',
			},
		],
	},
};
