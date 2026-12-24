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
