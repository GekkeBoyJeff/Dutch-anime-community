import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { LOADED_CONVENTION } from '@/modules/cons/consStoryData';

import ConventionContacts from './ConventionContacts';

// Who may change Cons, as list_cons_editors() gives them: the one who keeps the contact and the member on the list are
// left out of "Iemand van DAC", so only the third is offered.
const EDITORS = [
	{
		member_id: 1,
		name: 'Name Surname',
	},
	{
		member_id: 2,
		name: 'Other Name',
	},
	{
		member_id: 5,
		name: 'Third Name',
	},
];

const meta: Meta<typeof ConventionContacts> = {
	title: 'Dashboard/Cons/ConventionContacts',
	component: ConventionContacts,
	parameters: {
		dashboard: true,
		msw: [
			http.post('*/rest/v1/convention_contacts', () => new HttpResponse(null, { status: 201 })),
			http.patch('*/rest/v1/convention_contacts', () => new HttpResponse(null, { status: 204 })),
			http.delete('*/rest/v1/convention_contacts', () => new HttpResponse(null, { status: 204 })),
			http.post('*/rest/v1/convention_agreements', () => new HttpResponse(null, { status: 201 })),
			http.post('*/rest/v1/rpc/list_cons_editors', () => HttpResponse.json(EDITORS)),
		],
		docs: {
			story: {
				inline: false,
				height: '44rem',
			},
		},
	},
	args: {
		convention: LOADED_CONVENTION,
	},
};

export default meta;

type Story = StoryObj<typeof ConventionContacts>;

export const Default: Story = {};
