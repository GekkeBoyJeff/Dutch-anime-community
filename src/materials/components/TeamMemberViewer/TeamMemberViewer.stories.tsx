import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import TeamMemberViewer from './TeamMemberViewer';

const meta: Meta<typeof TeamMemberViewer> = {
	title: 'Components/TeamMemberViewer',
	component: TeamMemberViewer,
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component:
					'One person of the team on the full screen, opened from "Bekijk ledenkaart" on their team card: their member card large on the surface of their rank with the gold lines around it, who they are and what they do beside it (under it on a phone), and the previous and the next person. The arrow keys go through the team too. The card cannot be turned: its back, with the QR code, is the member’s own.',
			},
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
		items: [
			{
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
					photoUrl: '/media/demo-avatar.jpg',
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

export default meta;

type Story = StoryObj<typeof TeamMemberViewer>;

export const Default: Story = {};
