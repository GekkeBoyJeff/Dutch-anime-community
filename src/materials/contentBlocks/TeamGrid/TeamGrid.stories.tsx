// Storybook stories for the TeamGrid block, with example people in place of what loadTeam reads from Supabase: Default
// has the pills for the groups above the cards ("Het team"), CardsOnly the cards alone ("Over DAC").

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import TeamGrid from './TeamGrid';
import type { TeamPerson } from './TeamGrid';
import { teamGridEditor } from './TeamGrid.editor';

const MEMBERS: TeamPerson[] = [
	{
		group: 'leadership',
		card: {
			rank: 'oyabun',
			rankLabel: 'Oyabun',
			name: 'Name Surname',
			handle: '@name.surname',
			favoriteAnime: 'Frieren: Beyond Journey’s End',
			visits: 64,
			photoUrl: '/media/demo-avatar.jpg',
		},
		role: 'Oyabun',
		responsibilities: [
			'De leiding van DAC',
			'Beslissen over geld, met de penningmeester',
			'Wie een rol krijgt, ook in de moderatie',
		],
	},
	{
		group: 'leadership',
		card: {
			rank: 'head-yakuza',
			rankLabel: 'Hoofd yakuza',
			name: 'Name Surname',
			handle: '@name.surname',
			favoriteAnime: 'Fullmetal Alchemist: Brotherhood',
			visits: 31,
			photoUrl: '/media/demo-avatar.jpg',
		},
		role: 'Hoofd yakuza',
		responsibilities: [
			'Het team van yakuza',
			'De trials begeleiden en beoordelen',
			'Een rol geven: trial, yakuza of standcrew',
		],
	},
	{
		group: 'moderation',
		card: {
			rank: 'yakuza',
			rankLabel: 'Yakuza',
			name: 'Name Surname',
			handle: '@name.surname',
			favoriteAnime: 'Mob Psycho 100',
			visits: 12,
			photoUrl: '/media/demo-avatar.jpg',
		},
		role: 'Yakuza',
		responsibilities: [
			'Tickets en meldingen op Discord',
			'Een warn geven',
			'Bannen, als het echt moet',
		],
	},
	{
		group: 'moderation',
		card: {
			rank: 'trial-yakuza',
			rankLabel: 'Trial yakuza',
			name: 'Name Surname',
			handle: '@name.surname',
			favoriteAnime: 'Vinland Saga',
			visits: 7,
			photoUrl: '/media/demo-avatar.jpg',
		},
		role: 'Trial yakuza',
		responsibilities: [
			'Tickets en meldingen op Discord',
			'Een warn geven',
			'Bannen, als het echt moet',
		],
	},
	{
		group: 'events',
		card: {
			rank: 'event-manager',
			rankLabel: 'Eventmanager',
			name: 'Name Surname',
			handle: '@name.surname',
			favoriteAnime: 'Spy x Family',
			visits: 9,
			photoUrl: '/media/demo-avatar.jpg',
		},
		role: 'Event manager',
		responsibilities: [
			'Een meetup of con organiseren',
			'De plek, het rooster en de standcrew',
			'Zelf ook op de stand',
		],
	},
	{
		group: 'events',
		card: {
			rank: 'stand-staff',
			rankLabel: 'Standcrew',
			name: 'Name Surname',
			handle: '@name.surname',
			favoriteAnime: 'Haikyu!!',
			visits: 18,
			photoUrl: '/media/demo-avatar.jpg',
		},
		role: 'Stand-staff',
		responsibilities: [
			'Een shift op de stand op een con',
			'De fotobooth en kaarten scannen',
			'Wie langskomt even opvangen',
		],
	},
	{
		group: 'site',
		card: {
			rank: 'stand-staff',
			rankLabel: 'Standcrew',
			name: 'Name Surname',
			handle: '@name.surname',
			favoriteAnime: 'Delicious in Dungeon',
			visits: 18,
			photoUrl: '/media/demo-avatar.jpg',
		},
		role: 'Redacteur',
		responsibilities: [
			'Het nieuws en de bedankposts',
			'De pagina’s van de site aanpassen',
			'Samen met de web-developer, die het goedkeurt',
		],
	},
	{
		group: 'site',
		card: {
			rank: 'member',
			rankLabel: 'Lid',
			name: 'Name Surname',
			handle: '@name.surname',
			favoriteAnime: 'Steins;Gate',
			visits: 5,
			photoUrl: '/media/demo-avatar.jpg',
		},
		role: 'Web-developer',
		responsibilities: [
			'De site zelf, en dat hij blijft werken',
			'Pagina’s goedkeuren, toevoegen of weghalen',
			'Het dashboard voor het team',
		],
	},
];

const meta: Meta<typeof TeamGrid> = {
	title: 'ContentBlocks/Kaarten/TeamGrid',
	component: TeamGrid,
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: 'The people who run DAC, each as a card with their face, name, Discord username, group, role and what they do. With the groups (Het team) a pill per group above the cards keeps only that group. Without them (Over DAC) only the cards. "Bekijk ledenkaart" opens the person’s member card large, from where the previous and the next person are one click or arrow key away. Try it on Plum: that is how Het team stands.',
			},
		},
	},
	args: {
		items: MEMBERS,
	},
};

export default meta;

type Story = StoryObj<typeof TeamGrid>;

export const Default: Story = {
	args: teamGridEditor.startProps,
};

export const CardsOnly: Story = {
	args: {
		...teamGridEditor.startProps,
		heading: {
			label: 'Het team',
			title: 'Wie wat doet.',
			intro: 'Allemaal vrijwilligers, met hun kaart in de kleur van hun rol. Twee kanten: moderatie op Discord, en events in het echt.',
			link: {
				value: 'Het hele team',
				url: '/team',
			},
		},
		hasGroups: false,
		note: {
			title: 'Rollen worden gevraagd, niet verdiend',
			text: 'Iedereen begint als lid. Soms zoeken we vrijwilligers voor de stand, events of de site; de leiding vraagt mensen als er plek is.',
			action: {
				value: 'Wat er nu open staat',
				url: '/help-mee',
				icon: 'arrow-right',
			},
		},
	},
};
