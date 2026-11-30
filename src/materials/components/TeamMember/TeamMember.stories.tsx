import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import TeamMember from './TeamMember';

const meta: Meta<typeof TeamMember> = {
	title: 'Components/TeamMember',
	component: TeamMember,
	parameters: {
		docs: {
			description: {
				component:
					'One person of the team: their card on a CardStage in the colour of their rank, and the three things they are responsible for. Large on Het team (the card at L from the desktop up, with the role), small on Over DAC (the card at M, with "Is verantwoordelijk voor").',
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

export const Small: Story = {
	args: {
		size: 'small',
	},
};
