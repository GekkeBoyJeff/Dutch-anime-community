import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import TeamMember from './TeamMember';

const meta: Meta<typeof TeamMember> = {
	title: 'Components/TeamMember',
	component: TeamMember,
	parameters: {
		docs: {
			description: {
				component:
					'One person of the team: their face in the ring of their rank, their name and their role. Point at it or give it focus, and the face turns into their member card with the three things they are responsible for beside it (under it on a phone). opensTo says which way the card and the list grow, for a face near the right edge.',
			},
		},
	},
	args: {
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
};

export default meta;

type Story = StoryObj<typeof TeamMember>;

export const Default: Story = {};

export const RoleBesideRank: Story = {
	args: {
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
};
