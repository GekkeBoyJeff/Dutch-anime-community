import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import TeamMember from './TeamMember';

const meta: Meta<typeof TeamMember> = {
	title: 'Components/TeamMember',
	component: TeamMember,
	parameters: {
		column: 3,
		docs: {
			description: {
				component:
					'One person of the team as a card: a band with the lines of the member card (or their own banner, Banner) and their role, their face in the ring of their rank, their name with their Discord username and group, what they do, and "Bekijk ledenkaart", which opens their member card large. Someone without a name of their own shows their username once. The colours come from the colorset the card stands on; on Plum the ranks with a dark ring get a light one.',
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
		groupTitle: 'De leiding',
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

export const Banner: Story = {
	args: {
		media: { src: '/media/dac-meetup.webp' },
	},
};
