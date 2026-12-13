// Storybook stories for DeleteAccount: the row "Account verwijderen", which opens the dialog that lists what goes and
// what stays before you type VERWIJDEREN (Default). Mock Service Worker answers the delete: the member's folder of card
// banners, which is empty, and delete_my_account().

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import DeleteAccount from './DeleteAccount';

const meta: Meta<typeof DeleteAccount> = {
	title: 'Dashboard/Me/DeleteAccount',
	component: DeleteAccount,
	parameters: {
		layout: 'padded',
		dashboard: true,
		msw: [
			http.post('*/storage/v1/object/list/card-banners', () => HttpResponse.json([])),
			http.post('*/rest/v1/rpc/delete_my_account', () => new HttpResponse(null, { status: 204 })),
		],
		docs: {
			description: {
				component: '"Account verwijderen" on "Jij › Gegevens" (with a line under it) and on "Jij › Overzicht": the row, and the dialog it opens, which says what goes and what stays (warns, notes and bans, on the Discord ID only). The button stays off until VERWIJDEREN is typed; then it deletes the account and leads to "Je account is verwijderd".',
			},
			story: {
				inline: false,
				height: '44rem',
			},
		},
	},
	args: {
		title: 'Account verwijderen',
		sub: 'Alles gaat weg, behalve warns en notities',
	},
};

export default meta;

type Story = StoryObj<typeof DeleteAccount>;

export const Default: Story = {};
