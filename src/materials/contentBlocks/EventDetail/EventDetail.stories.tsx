// Storybook stories for the EventDetail block, one per state of its sign-up: a meetup with few places left (Default),
// going, full, a con, an online evening, and a meetup that took place with its thank-you post (Past) and without one
// (PastWithoutReport), each with example data in place of what the site reads from Evenementen.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import EventDetail from './EventDetail';
import { eventDetailEditor } from './EventDetail.editor';

const meta: Meta<typeof EventDetail> = {
	title: 'ContentBlocks/Agenda en nieuws/EventDetail',
	component: EventDetail,
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: 'The page of one event: the photo, the kind and the price, the title, the date and the place, the ticket with who else is going, what happens, who organises it, the programme and what is good to know. From the tablet up the sign-up is a card; on a phone it is Ik ga over the full width with one line under it, right below the date and the place, and nothing stays fixed at the bottom of the screen. The sign-up follows the event: places left (gold when few), going with the address, full with the waiting list, your own con ticket with Ik ben er ook, free online, or over with its thank-you post.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof EventDetail>;

// The link back above the event, as on its own page.
const AGENDA_LINK = {
	value: 'Agenda',
	url: '/agenda/',
};

export const Default: Story = {
	args: {
		...eventDetailEditor.startProps,
		back: AGENDA_LINK,
		media: {
			src: '/media/spelletjesmiddag.webp',
			alt: 'Leden aan tafel bij een spelletjesmiddag',
		},
		kind: 'Meetup',
		price: 'Gratis',
		title: 'Spelletjesmiddag in Den Haag',
		dateLabel: 'Zaterdag 17 januari',
		timeLabel: '13:00 tot 18:00',
		placeLabel: 'Spellenhuis, Den Haag',
		placeNote: 'Het adres zie je als je je hebt aangemeld',
		ticket: {
			title: 'Gratis · nog 8 plekken',
			tone: 'gold',
			note: 'Je meldt je aan met je Discord-account.',
			action: {
				value: 'Ik ga',
				icon: 'arrow-right',
			},
			line: {
				places: 'Nog 8 plekken',
				value: '16 gaan er al',
				note: 'Je meldt je aan met je Discord-account.',
			},
		},
		going: {
			items: [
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
				{
					src: '/media/demo-avatar.jpg',
				},
			],
			value: 'Name, Name en 14 anderen gaan',
		},
		host: {
			label: 'Georganiseerd door',
			name: 'Name Surname · eventmanager',
			avatarUrl: '/media/demo-avatar.jpg',
		},
		about: {
			title: 'Wat we doen',
			text: 'Een middag bordspellen en kaartspellen, van Dobble tot Catan. Neem gerust je eigen spel mee. Er is altijd iemand die de regels uitlegt, dus je hoeft niets te kennen.',
		},
		programme: {
			title: 'Programma',
			items: [
				{
					label: '13:00',
					value: 'Binnenkomen en kennismaken',
				},
				{
					label: '13:30',
					value: 'Spellen aan tafel',
				},
				{
					label: '16:00',
					value: 'Anime-quiz',
				},
				{
					label: '18:00',
					value: 'Wie wil, eet nog samen',
				},
			],
		},
		goodToKnow: {
			title: 'Goed om te weten',
			items: [
				{
					label: 'Mee',
					value: 'Je eigen spel, als je wilt. Drinken is er.',
				},
				{
					label: 'Leeftijd',
					value: '18+',
				},
			],
		},
	},
};

export const Going: Story = {
	args: {
		...Default.args,
		placeNote: 'Prinsegracht 12, Den Haag',
		ticket: {
			title: 'Je gaat',
			icon: 'check',
			note: 'Het adres: Spellenhuis, Prinsegracht 12, Den Haag.',
			action: {
				value: 'In je agenda',
				variant: 'outline',
				icon: 'calendar',
			},
			link: {
				lead: 'Kan je toch niet?',
				value: 'Afmelden',
				url: '/dashboard/evenementen/evenement/?id=1',
			},
			line: { value: 'Je gaat' },
		},
	},
};

export const Full: Story = {
	args: {
		...Default.args,
		ticket: {
			title: 'Vol · 3 op de wachtlijst',
			note: 'Komt er een plek vrij, dan krijg je een bericht op Discord.',
			action: {
				value: 'Op de wachtlijst',
				variant: 'outline',
			},
			line: { value: 'Vol · 3 mensen op de wachtlijst' },
		},
	},
};

export const Con: Story = {
	args: {
		back: AGENDA_LINK,
		media: {
			src: '/media/hmia-2024-groep.webp',
			alt: 'De groepsfoto bij de DAC-stand',
		},
		kind: 'Con',
		price: 'Eigen conticket',
		title: 'Heroes Made in Asia',
		dateLabel: 'Zaterdag 31 januari',
		timeLabel: 'Hele dag',
		placeLabel: 'Gorinchem',
		ticket: {
			title: 'Eigen conticket nodig',
			note: 'Kaartjes koop je bij Heroes Made in Asia. Zeg hier dat je komt, dan zie je wie er nog meer is.',
			action: {
				value: 'Ik ben er ook',
			},
			link: {
				value: 'Kaartjes bij Heroes Made in Asia',
				url: 'https://www.made-in-asia.nl',
			},
			line: {
				value: '118 gaan er al',
				note: 'Kaartjes koop je bij Heroes Made in Asia. Zeg hier dat je komt, dan zie je wie er nog meer is.',
			},
		},
		going: {
			items: [
				{
					src: '/media/demo-avatar.jpg',
				},
				{
				},
				{
					src: '/media/demo-avatar.jpg',
				},
			],
			value: 'Name, Name en 118 anderen gaan',
		},
		host: {
			label: 'Georganiseerd door',
			name: 'Het standteam',
			avatarUrl: '/media/dac-logo.svg',
		},
		about: {
			title: 'Wat we doen',
			text: 'De DAC-stand met de fotobooth, het vriendenboekje en de DAC Meet.',
		},
	},
};

export const Online: Story = {
	args: {
		back: AGENDA_LINK,
		placeholder: 'online',
		kind: 'Online',
		price: 'Gratis',
		title: 'Watchparty in #cinema',
		dateLabel: 'Vrijdag 19 december',
		timeLabel: '20:00',
		placeLabel: 'Discord, #cinema',
		ticket: {
			title: 'Gratis, zonder aanmelden',
			note: 'Om 20:00 in #cinema. Schuif gewoon aan.',
			action: {
				value: 'Naar Discord',
				url: 'https://discord.gg/',
				icon: 'arrow-up-right',
			},
			line: { value: 'Om 20:00 in #cinema.' },
		},
		about: {
			title: 'Wat we doen',
			text: 'Drie afleveringen, samen kijken en kletsen in de chat.',
		},
	},
};

export const Past: Story = {
	args: {
		back: AGENDA_LINK,
		media: {
			src: '/media/efteling-groep.webp',
			alt: '',
		},
		kind: 'Meetup',
		price: 'Gratis',
		title: 'Efteling-meet',
		dateLabel: 'Zondag 6 december',
		timeLabel: '10:00',
		placeLabel: 'Efteling, Kaatsheuvel',
		ticket: {
			title: 'Geweest · zondag 6 december',
			note: '16 mensen waren erbij.',
			action: {
				value: 'Lees de bedankpost',
				url: '/nieuws/verslag-efteling-meet/',
				variant: 'outline',
				icon: 'arrow-right',
			},
			line: { value: 'Geweest · 16 waren erbij' },
		},
		going: {
			items: [
				{
					src: '/media/demo-avatar.jpg',
				},
				{
				},
				{
					src: '/media/demo-avatar.jpg',
				},
			],
			value: 'Name, Name en 14 anderen waren er',
		},
		about: {
			title: 'Wat we doen',
			text: 'We spraken om 10:00 af bij de entree en lunchten om 13:00 bij restaurant Het Witte Paard.',
		},
	},
};

export const PastWithoutReport: Story = {
	args: {
		...Past.args,
		media: undefined,
		placeholder: 'sage',
		ticket: {
			title: 'Geweest · zondag 6 december',
			note: '16 mensen waren erbij. Er is nog geen bedankpost.',
			line: { value: 'Geweest · 16 waren erbij' },
		},
	},
};
