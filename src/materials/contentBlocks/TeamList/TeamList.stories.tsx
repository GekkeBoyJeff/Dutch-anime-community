// Storybook stories for the TeamList block. Default shows the editor's startProps with example people in place of what
// loadTeam reads from Supabase; WithHeading the same team under a head, as lower on a page.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import type { TeamPerson } from '@/modules/members/data/team';

import TeamList from './TeamList';
import { teamListEditor } from './TeamList.editor';

// An example team, as loadTeam gives it: the highest rank first, one person with a site role besides their rank, one
// without a photo and one who wrote nothing about themselves. The head of Het team shows the same people.
export const TEAM_PEOPLE: TeamPerson[] = [
	{
		card: {
			rank: 'oyabun',
			rankLabel: 'Oyabun',
			name: 'Name Surname',
			handle: '@name.surname1',
			favoriteAnime: 'Frieren: Beyond Journey’s End',
			visits: 12,
			teamGroup: 'De leiding',
			photoUrl: '/media/demo-avatar.jpg',
			about: 'Ik zit bij DAC sinds de server nog twintig leden had. Ik let erop dat het een plek blijft waar iedereen zich welkom voelt.',
		},
		group: 'leadership',
		roleKey: 'oyabun',
		role: 'Oyabun',
		extraRoles: [],
	},
	{
		card: {
			rank: 'oyabun',
			rankLabel: 'Oyabun',
			name: 'Name Surname',
			handle: '@name.surname2',
			favoriteAnime: 'Frieren: Beyond Journey’s End',
			visits: 12,
			teamGroup: 'De leiding',
			photoUrl: '/media/demo-avatar.jpg',
			about: 'Ik spreek met de cons af wat DAC daar doet. Buiten DAC: te veel koffie en elke week One Piece.',
		},
		group: 'leadership',
		roleKey: 'oyabun',
		role: 'Oyabun',
		extraRoles: [
			'editor',
		],
	},
	{
		card: {
			rank: 'head-yakuza',
			rankLabel: 'Hoofd yakuza',
			name: 'Name Surname',
			handle: '@name.surname3',
			favoriteAnime: 'Frieren: Beyond Journey’s End',
			visits: 12,
			teamGroup: 'De leiding',
			photoUrl: '/media/demo-avatar.jpg',
			about: 'Ik leid de yakuza en neem nieuwe trials onder mijn hoede. Twijfel je over een melding? Stuur me een bericht.',
		},
		group: 'leadership',
		roleKey: 'head_yakuza',
		role: 'Hoofd yakuza',
		extraRoles: [],
	},
	{
		card: {
			rank: 'yakuza',
			rankLabel: 'Yakuza',
			name: 'Name Surname',
			handle: '@name.surname4',
			favoriteAnime: 'Frieren: Beyond Journey’s End',
			visits: 12,
			teamGroup: 'De moderatie',
			photoUrl: '/media/demo-avatar.jpg',
			about: 'Meestal ben ik degene die je ticket oppakt. Ik ben een avondmens, dus na tienen ben ik vaak nog online.',
		},
		group: 'moderation',
		roleKey: 'yakuza',
		role: 'Yakuza',
		extraRoles: [],
	},
	{
		card: {
			rank: 'yakuza',
			rankLabel: 'Yakuza',
			name: 'Name Surname',
			handle: '@name.surname5',
			favoriteAnime: 'Frieren: Beyond Journey’s End',
			visits: 12,
			teamGroup: 'De moderatie',
			about: 'Ik bouw de site en het dashboard voor het team. Zie je een fout op de site, meld het dan op Discord.',
		},
		group: 'moderation',
		roleKey: 'yakuza',
		role: 'Yakuza',
		extraRoles: [
			'web_developer',
		],
	},
	{
		card: {
			rank: 'trial-yakuza',
			rankLabel: 'Trial yakuza',
			name: 'Name Surname',
			handle: '@name.surname6',
			favoriteAnime: 'Frieren: Beyond Journey’s End',
			visits: 12,
			teamGroup: 'De moderatie',
			photoUrl: '/media/demo-avatar.jpg',
			about: 'Net begonnen als trial. Ik leer veel van de anderen en ben er vooral in de avond.',
		},
		group: 'moderation',
		roleKey: 'trial_yakuza',
		role: 'Trial yakuza',
		extraRoles: [],
	},
	{
		card: {
			rank: 'event-manager',
			rankLabel: 'Event manager',
			name: 'Name Surname',
			handle: '@name.surname7',
			favoriteAnime: 'Frieren: Beyond Journey’s End',
			visits: 12,
			teamGroup: 'Events en de stand',
			photoUrl: '/media/demo-avatar.jpg',
			about: 'Ik regel de meetups en de stand op cons. Heb je een idee voor een meetup in jouw stad? Stuur het me.',
		},
		group: 'events',
		roleKey: 'event_manager',
		role: 'Event manager',
		extraRoles: [],
	},
	{
		card: {
			rank: 'stand-staff',
			rankLabel: 'Stand-staff',
			name: 'Name Surname',
			handle: '@name.surname8',
			favoriteAnime: 'Frieren: Beyond Journey’s End',
			visits: 12,
			teamGroup: 'Events en de stand',
			photoUrl: '/media/demo-avatar.jpg',
			about: 'Ik schrijf het nieuws en de bedankposts na elke con. Mis je iets op de site? Laat het me weten.',
		},
		group: 'events',
		roleKey: 'stand_staff',
		role: 'Stand-staff',
		extraRoles: [
			'editor',
		],
	},
	{
		card: {
			rank: 'stand-staff',
			rankLabel: 'Stand-staff',
			name: 'Name Surname',
			handle: '@name.surname9',
			favoriteAnime: 'Frieren: Beyond Journey’s End',
			visits: 12,
			teamGroup: 'Events en de stand',
			photoUrl: '/media/demo-avatar.jpg',
		},
		group: 'events',
		roleKey: 'stand_staff',
		role: 'Stand-staff',
		extraRoles: [],
	},
];

const meta: Meta<typeof TeamList> = {
	title: 'ContentBlocks/Lijsten/TeamList',
	component: TeamList,
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: 'The people who run DAC, per group: how many they are, what the group does and what each of its roles does, beside the people as rows with their face, name, role and the first two lines of what they wrote about themselves. Hovering a row shows all of it in a dark balloon, with a site role held besides ("Ook redacteur"); a click opens the person’s member card large, from where the rest of the team is one click or arrow key away. A group without people is left out.',
			},
		},
	},
	args: {
		items: TEAM_PEOPLE,
	},
};

export default meta;

type Story = StoryObj<typeof TeamList>;

export const Default: Story = {
	args: teamListEditor.startProps,
};

export const WithHeading: Story = {
	args: {
		...teamListEditor.startProps,
		heading: {
			label: 'Het team',
			title: 'Wie wat doet.',
			link: {
				value: 'Het hele team',
				url: '/team/',
			},
		},
	},
};
