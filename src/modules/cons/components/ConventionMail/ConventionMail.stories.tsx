import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { LOADED_CONVENTION } from '@/modules/cons/consStoryData';

import ConventionMail from './ConventionMail';

const meta: Meta<typeof ConventionMail> = {
	title: 'Dashboard/Cons/ConventionMail',
	component: ConventionMail,
	parameters: {
		msw: [
			http.post('*/rest/v1/rpc/set_convention_mail_addresses', () => new HttpResponse(null, { status: 204 })),
		],
		docs: {
			story: {
				inline: false,
				height: '36rem',
			},
		},
	},
	args: {
		convention: LOADED_CONVENTION,
	},
};

export default meta;

type Story = StoryObj<typeof ConventionMail>;

export const Default: Story = {};
