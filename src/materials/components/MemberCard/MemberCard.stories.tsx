import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import MemberCard from './MemberCard';

const meta: Meta<typeof MemberCard> = {
	title: 'Components/MemberCard',
	component: MemberCard,
	parameters: {
		layout: 'centered',
		docs: {
			description: {
				component:
					'A member\'s DAC card, in the colours of their rank, with a metal rim for supporters. It comes in two sizes, L and M (M on a phone, growing to L from the tablet width up), and always carries everything; an interactive card tilts towards the pointer and turns around in 3D to the QR code on its back.',
			},
		},
	},
	args: {
		rank: 'member',
		rankLabel: 'Lid',
		name: 'Name Surname',
		handle: '@name.surname',
		favoriteAnime: 'Frieren: Beyond Journey’s End',
		visits: 3,
		photoUrl: '/media/demo-avatar.jpg',
		cardToken: 'dac-demo-7f3k9q2m',
	},
};

export default meta;

type Story = StoryObj<typeof MemberCard>;

export const Default: Story = {};

export const SizeM: Story = {
	args: {
		size: 'm',
	},
};

export const Moderator: Story = {
	args: {
		rank: 'yakuza',
		rankLabel: 'Yakuza',
		favoriteAnime: 'Mob Psycho 100',
		visits: 12,
	},
};

export const Supporter: Story = {
	args: {
		tier: 'kaikei',
	},
};

export const Interactive: Story = {
	args: {
		isInteractive: true,
		dragHint: 'Sleep om je kaart te draaien',
	},
};
