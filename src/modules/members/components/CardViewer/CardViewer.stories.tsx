import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import CardViewer from './CardViewer';

const meta: Meta<typeof CardViewer> = {
	title: 'Components/CardViewer',
	component: CardViewer,
	parameters: {
		layout: 'fullscreen',
		docs: {
			// The open view covers the page, so the story gets its own frame on the docs page.
			story: {
				inline: false,
				iframeHeight: 900,
			},
		},
	},
	args: {
		open: true,
		value: 0,
		canTurn: true,
		items: [
			{
				card: {
					rank: 'member',
					rankLabel: 'Lid',
					name: 'Name Surname',
					handle: '@name.surname',
					favoriteAnime: 'Frieren: Beyond Journey’s End',
					visits: 3,
					photoUrl: '/media/demo-avatar.jpg',
					cardToken: 'dac-demo-7f3k9q2m',
				},
			},
		],
	},
};

export default meta;

type Story = StoryObj<typeof CardViewer>;

export const Default: Story = {};

export const Team: Story = {
	args: {
		items: [
			{
				card: {
					rank: 'oyabun',
					rankLabel: 'Oyabun',
					name: 'Name Surname',
					handle: '@name.surname',
					favoriteAnime: 'Frieren: Beyond Journey’s End',
					visits: 64,
					teamGroup: 'De leiding',
					photoUrl: '/media/demo-avatar.jpg',
					about: 'Sinds 2019 bij DAC. Kijkt alles van Ghibli en staat elk jaar op Abunai.',
				},
				role: 'Oyabun',
				groupTitle: 'De leiding',
				responsibilities: [
					'De leiding van DAC',
					'Beslissen over geld, met de penningmeester',
					'Wie een rol krijgt, ook in de moderatie',
				],
			},
			{
				card: {
					rank: 'event-manager',
					rankLabel: 'Eventmanager',
					name: 'Other Name',
					handle: '@other.name',
					favoriteAnime: 'Spy x Family',
					visits: 9,
					teamGroup: 'Events en de stand',
					photoUrl: '/media/demo-avatar.jpg',
					about: 'Plant de meetups en weet altijd waar de beste ramen zit.',
				},
				role: 'Event manager',
				groupTitle: 'Events en de stand',
				responsibilities: [
					'Een meetup of con organiseren',
					'De plek, het rooster en de standcrew',
					'Zelf ook op de stand',
				],
			},
			{
				card: {
					rank: 'trial-yakuza',
					rankLabel: 'Trial yakuza',
					name: 'third.name',
					handle: '@third.name',
					favoriteAnime: 'Vinland Saga',
					visits: 7,
					teamGroup: 'De moderatie',
					photoUrl: '/media/demo-avatar.jpg',
				},
				role: 'Trial yakuza',
				groupTitle: 'De moderatie',
				responsibilities: [
					'Meelezen bij tickets',
					'Een warn voorstellen; een yakuza beslist',
					'Een proefperiode van 30 dagen',
				],
			},
		],
	},
};
