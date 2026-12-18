// Storybook stories for ConnectedEvent: a meetup's page with who goes and the places left brought up to date (Default),
// the same meetup once it is full (Full), and the page as it was built when the live numbers do not load (Failed). Mock
// Service Worker answers who_goes().

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import type { EventDetailProps } from '@/materials/contentBlocks/EventDetail/EventDetail';

import ConnectedEvent from './ConnectedEvent';

// The event as the build hands it over: the ticket and the phone bar with the places the host set, and who went at the
// moment of the build.
const EVENT: EventDetailProps = {
	breadcrumb: [
		{
			value: 'Agenda',
			url: '/agenda/',
		},
		{
			value: 'Spelletjesmiddag',
		},
	],
	media: {
		src: '/media/spelletjesmiddag.webp',
		alt: 'Leden aan tafel bij een spelletjesmiddag',
	},
	kind: 'Meetup',
	price: 'Gratis',
	title: 'Spelletjesmiddag',
	day: '17',
	month: 'jan',
	dateLabel: 'Zaterdag 17 januari',
	timeLabel: '13:00 tot 18:00',
	placeLabel: 'Centrum',
	placeNote: 'Het adres zie je als je je hebt aangemeld',
	ticket: {
		title: 'Nog 12 plekken',
		note: 'Je meldt je aan met je Discord-account',
		action: {
			value: 'Ik ga',
		},
	},
	going: {
		items: [
			{
				src: '/media/demo-avatar.jpg',
			},
		],
		value: 'Name gaat',
	},
	about: {
		title: 'Wat we doen',
		text: 'Een middag bordspellen en kaartspellen. Neem gerust je eigen spel mee.',
	},
	phoneBar: {
		title: 'Spelletjesmiddag',
		line: 'Za 17 jan',
	},
};

// What who_goes() gives for the event (returns table, so a list): who signed up, the places left, and the first names
// and photos of those who show their name. The second face has no photo, so Amelia shows.
const WHO_GOES = {
	slug: 'spelletjesmiddag',
	going: 24,
	places_left: 8,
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
				component: 'An event\'s page on the site: the EventDetail block as it was built, with who goes and the places left asked again in the browser. "Ik ga" leads a signed-in member to the event in the dashboard and anyone else to "Inloggen" first.',
			},
			story: {
				inline: false,
				height: '60rem',
			},
		},
	},
	args: {
		event: EVENT,
		path: '/events/spelletjesmiddag/',
		signUpUrl: '/dashboard/evenementen/evenement/?id=4',
	},
};

export default meta;

type Story = StoryObj<typeof ConnectedEvent>;

export const Default: Story = {};

export const Full: Story = {
	parameters: {
		msw: [
			http.post('*/rest/v1/rpc/who_goes', () => HttpResponse.json([
				{
					...WHO_GOES,
					going: 32,
					places_left: 0,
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
