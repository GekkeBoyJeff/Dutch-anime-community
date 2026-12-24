import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { LOADED_CONVENTION } from '@/modules/cons/consStoryData';

import ConventionAgreements from './ConventionAgreements';

const meta: Meta<typeof ConventionAgreements> = {
	title: 'Dashboard/Cons/ConventionAgreements',
	component: ConventionAgreements,
	parameters: {
		msw: [
			http.post('*/rest/v1/convention_agreements', () => new HttpResponse(null, { status: 201 })),
		],
	},
	args: {
		items: LOADED_CONVENTION.agreements,
		conventionId: 1,
	},
};

export default meta;

type Story = StoryObj<typeof ConventionAgreements>;

export const Default: Story = {};
