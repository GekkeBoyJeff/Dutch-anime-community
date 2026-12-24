import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import PostCard from './PostCard';

const meta: Meta<typeof PostCard> = {
	title: 'Components/PostCard',
	component: PostCard,
	args: {
		title: 'Kom langs bij de stand op Dutch Comic Con',
		label: 'Nieuws',
		date: '12 november',
		intro: 'Zaterdag en zondag staan we in de Fan Village, plek F12. Kom even zitten, doe mee met de quiz of laat je kaart scannen.',
		media: {
			src: '/media/demo-photo.jpg',
			alt: '',
		},
		url: '/nieuws',
	},
};

export default meta;

type Story = StoryObj<typeof PostCard>;

export const Default: Story = {};

export const WithAuthor: Story = {
	args: {
		author: {
			name: 'Name Surname',
			role: 'Redacteur',
			avatarUrl: '/media/demo-avatar.jpg',
		},
	},
};
