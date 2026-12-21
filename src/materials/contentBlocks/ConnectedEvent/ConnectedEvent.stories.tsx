// Storybook stories for ConnectedEvent: a meetup's page with who goes and the places left brought up to date (Default),
// the same meetup for a member who signed up, with the address (Going), once it is full (Full), and the page as it was
// built when the live numbers do not load (Failed). Mock Service Worker answers who_goes() and the address.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import type { EventDetailProps } from '@/materials/contentBlocks/EventDetail/EventDetail';

import ConnectedEvent from './ConnectedEvent';

// The event as the build hands it over: the sign-up with the places the host set.
const EVENT: EventDetailProps = {
	back: {
		value: 'Agenda',
		url: '/agenda/',
	},
	media: {
		src: '/media/spelletjesmiddag.webp',
		alt: 'Leden aan tafel bij een spelletjesmiddag',
	},
	kind: 'Meetup',
	price: 'Gratis',
	title: 'Spelletjesmiddag',
	dateLabel: 'Zaterdag 17 januari',
	timeLabel: '13:00 tot 18:00',
	placeLabel: 'Spellenhuis, Den Haag',
	placeNote: 'Het adres zie je als je je hebt aangemeld',
	ticket: {
		title: 'Gratis · 30 plekken',
		note: 'Je meldt je aan met je Discord-account.',
		action: {
			value: 'Ik ga',
			icon: 'arrow-right',
		},
		line: {
			value: '30 plekken',
			note: 'Je meldt je aan met je Discord-account.',
		},
	},
	about: {
		title: 'Wat we doen',
		text: 'Een middag bordspellen en kaartspellen. Neem gerust je eigen spel mee.',
	},
};

// What who_goes() gives for the event (returns table, so a list): who signed up, the places left, and the first names
// and photos of those who show their name. The second face has no photo, so Amelia shows.
const WHO_GOES = {
	slug: 'spelletjesmiddag',
	going: 24,
	places_left: 8,
	waiting: 0,
	own_status: null,
	starts_at: '2099-01-17T12:00:00Z',
	face_names: ['Name', 'Second'],
	face_photos: ['/media/demo-avatar.jpg'],
};

const meta: Meta<typeof ConnectedEvent> = {
	title: 'Site/ConnectedEvent',
	component: ConnectedEvent,
	parameters: {
		layout: 'fullscreen',
		msw: [
			http.post('*/rest/v1/rpc/who_goes', () => HttpResponse.json([WHO_GOES])),
		],
		docs: {
			description: {
				component: 'An event\'s page on the site: the EventDetail block as it was built, with who goes, the places left, the waiting list and your own place asked again in the browser. "Ik ga" leads a signed-in member to the event in the dashboard and anyone else to "Inloggen" first; who goes gets the address, "In je agenda" and "Afmelden".',
			},
			story: {
				inline: false,
				height: '60rem',
			},
		},
	},
	args: {
		event: EVENT,
		signUp: {
			kind: 'meetup',
			name: 'Spelletjesmiddag',
			place: 'Spellenhuis, Den Haag',
			startTime: '13:00',
			price: 'Gratis',
			needsConTicket: false,
			signupLimit: 30,
			hasWaitlist: true,
			manageUrl: '/dashboard/evenementen/evenement/?id=4',
		},
		calendar: {
			event: {
				id: 4,
				slug: 'spelletjesmiddag',
				name: 'Spelletjesmiddag',
				place: 'Spellenhuis, Den Haag',
				is_weekly: false,
				contribution: null,
				contribution_cents: null,
				bring_along: 'Je eigen spel, als je wilt.',
			},
			startsAt: new Date('2099-01-17T12:00:00Z'),
			endsAt: new Date('2099-01-17T17:00:00Z'),
		},
		calendarProgramme: [],
	},
};

export default meta;

type Story = StoryObj<typeof ConnectedEvent>;

export const Default: Story = {};

export const Going: Story = {
	parameters: {
		msw: [
			http.post('*/rest/v1/rpc/who_goes', () => HttpResponse.json([
				{
					...WHO_GOES,
					own_status: 'signed_up',
				},
			])),
			http.get('*/rest/v1/event_addresses', () => HttpResponse.json({ address: 'Prinsegracht 12, Den Haag' })),
		],
	},
};

export const Full: Story = {
	parameters: {
		msw: [
			http.post('*/rest/v1/rpc/who_goes', () => HttpResponse.json([
				{
					...WHO_GOES,
					going: 32,
					places_left: 0,
					waiting: 3,
				},
			])),
		],
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
