// Storybook stories for ConventionAgreements: two lines of what was agreed with a con, under the field that writes down
// a new one, as someone who may change Cons sees it on "Contacten" (Default); without conventionId it shows only the
// lines, as on the "Overzicht". Mock Service Worker answers "Opslaan".

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { LOADED_CONVENTION } from '@/materials/dashboard/cons/ConventionOverview/ConventionOverview.stories';

import ConventionAgreements from './ConventionAgreements';

const meta: Meta<typeof ConventionAgreements> = {
	title: 'Dashboard/Cons/ConventionAgreements',
	component: ConventionAgreements,
	parameters: {
		layout: 'padded',
		msw: [
			http.post('*/rest/v1/convention_agreements', () => new HttpResponse(null, { status: 201 })),
		],
		docs: {
			description: {
				component: 'What was agreed with a con, newest first: each line with the face and first name of who wrote it down and the day, under a one-line field that writes down a new line when the page passes the convention.',
			},
		},
	},
	args: {
		items: LOADED_CONVENTION.agreements,
		conventionId: 1,
	},
};

export default meta;

type Story = StoryObj<typeof ConventionAgreements>;

export const Default: Story = {};
