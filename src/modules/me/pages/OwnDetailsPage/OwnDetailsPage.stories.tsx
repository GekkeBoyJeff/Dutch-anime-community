import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { ANIME_TITLES_ANSWER } from '@/modules/me/components/CardAnimeField/CardAnimeField.stories';

import OwnDetailsPage from './OwnDetailsPage';

// The member's own row with the columns the form changes, as the members table gives it with .single(): one object.
// The story member is in the team, so the form also shows "Over jou".
const DETAILS = {
	discord_name: 'Name Surname',
	discord_avatar_url: '/media/demo-avatar.jpg',
	display_name: 'Name',
	favourite_anime: 'Frieren',
	card_photo: 'discord',
	shows_in_who_goes: true,
	about: 'Regelt de stand op de cons en houdt de Discord gezellig.',
};

const meta: Meta<typeof OwnDetailsPage> = {
	title: 'Dashboard/Me/OwnDetailsPage',
	component: OwnDetailsPage,
	parameters: {
		dashboard: true,
		dashboardFrame: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/jij/gegevens/',
			},
		},
		msw: [
			http.get('*/rest/v1/members', () => HttpResponse.json(DETAILS)),
			ANIME_TITLES_ANSWER,
		],
		docs: {
			story: {
				inline: false,
				height: '52rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof OwnDetailsPage>;

export const Default: Story = {};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
