// Storybook stories for AccountDeletedPage: the page after deleting your account, with what is gone and what stays and
// the way back to the site (Default). It signs out on this device when it opens: Storybook keeps no session, so that
// only clears Storybook's own storage; were one there, the logout request goes to Storybook's made-up Supabase address,
// and Mock Service Worker answers it.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import AccountDeletedPage from './AccountDeletedPage';

import './AccountDeletedPage.scss';

const meta: Meta<typeof AccountDeletedPage> = {
	title: 'Site/AccountDeletedPage',
	component: AccountDeletedPage,
	parameters: {
		layout: 'fullscreen',
		// The page draws its own frame (the page background, the logo, the white panel), not the site's.
		siteFrame: false,
		msw: [
			http.post('*/auth/v1/logout', () => new HttpResponse(null, { status: 204 })),
		],
		docs: {
			description: {
				component: '"Je account is verwijderd", at /account-verwijderd/: what is gone and what stays, in the frame of the dashboard without its menu, and the way back to the site; a phone has that button in a bar at the bottom. It signs you out on this device.',
			},
			story: {
				inline: false,
				height: '40rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof AccountDeletedPage>;

export const Default: Story = {};
