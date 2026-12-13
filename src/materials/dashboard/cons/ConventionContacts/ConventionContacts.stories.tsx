// Storybook stories for ConventionContacts: the tab "Contacten" of a convention with three people at the con, who at DAC
// keeps the contact, a member with what they do for this con and two lines of what was agreed, as someone who may change
// Cons sees it (Default). Mock Service Worker answers its saves, and who may be chosen for "Iemand van DAC".

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { LOADED_CONVENTION } from '@/materials/dashboard/cons/ConventionOverview/ConventionOverview.stories';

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
		layout: 'padded',
		dashboard: true,
		msw: [
			http.post('*/rest/v1/convention_contacts', () => new HttpResponse(null, { status: 201 })),
			http.patch('*/rest/v1/convention_contacts', () => new HttpResponse(null, { status: 204 })),
			http.delete('*/rest/v1/convention_contacts', () => new HttpResponse(null, { status: 204 })),
			http.post('*/rest/v1/convention_agreements', () => new HttpResponse(null, { status: 201 })),
			http.post('*/rest/v1/rpc/list_cons_editors', () => HttpResponse.json(EDITORS)),
		],
		docs: {
			description: {
				component: 'The tab "Contacten" of a convention: for whoever may change Cons the people at the con with their role, how to reach them and a note, each opening their contact, then who at DAC keeps the contact and the members with what they do for this con side by side in a band, and what was agreed with the con. With edit access to Cons they are added, changed and removed here, and what was agreed is written down here.',
			},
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
