import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import DownloadOwnData from './DownloadOwnData';

// The member's own row, as the members table gives it with .single(): one object, not a list.
const OWN_MEMBER = {
	discord_name: 'Name Surname',
	discord_handle: 'namesurname',
	display_name: null,
	favourite_anime: 'Frieren',
	card_photo: 'discord',
	card_photo_url: null,
	show_on_thank_you_wall: false,
	rank: 'oyabun',
	answered_card_steps: ['name', 'photo', 'anime', 'about', 'notifications'],
};

const meta: Meta<typeof DownloadOwnData> = {
	title: 'Dashboard/Me/DownloadOwnData',
	component: DownloadOwnData,
	parameters: {
		list: true,
		dashboard: true,
		msw: [
			http.get('*/rest/v1/members', () => HttpResponse.json(OWN_MEMBER)),
			http.get('*/rest/v1/member_internal_roles', () => HttpResponse.json([])),
			http.get('*/rest/v1/notification_preferences', () => HttpResponse.json([])),
			http.get('*/rest/v1/notifications', () => HttpResponse.json([])),
			http.get('*/rest/v1/push_subscriptions', () => HttpResponse.json([])),
		],
		docs: {
			story: {
				inline: false,
				height: '28rem',
			},
		},
	},
	args: {
		title: 'Download wat we van je hebben',
		sub: 'Een bestand met je kaart, je gegevens en je meldingen',
	},
};

export default meta;

type Story = StoryObj<typeof DownloadOwnData>;

export const Default: Story = {};
