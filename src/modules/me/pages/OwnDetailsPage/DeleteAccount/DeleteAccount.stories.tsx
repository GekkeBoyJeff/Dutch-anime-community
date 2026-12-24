import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import DeleteAccount from './DeleteAccount';

const meta: Meta<typeof DeleteAccount> = {
	title: 'Dashboard/Me/DeleteAccount',
	component: DeleteAccount,
	parameters: {
		list: true,
		dashboard: true,
		msw: [
			http.post('*/rest/v1/rpc/delete_my_account', () => new HttpResponse(null, { status: 204 })),
		],
		docs: {
			story: {
				inline: false,
				height: '44rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof DeleteAccount>;

export const Default: Story = {};
