// Storybook stories for AddStaffDialog: "Staff toevoegen" open on "Een lid", where typing two letters finds members and
// Second Member shows as already on the staff (Default); "Alleen een naam", for someone without an account, is the
// second choice in the same dialog. Mock Service Worker answers the member search (search_hosts).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';
import { fn } from 'storybook/test';

import AddStaffDialog from './AddStaffDialog';

// The members search_hosts() finds for any search of two letters or more, as "Staff toevoegen" and the host of a
// programme part ask it.
export const HOST_SEARCH_ANSWERS = [
	http.post('*/rest/v1/rpc/search_hosts', () => HttpResponse.json([
		{
			member_id: 2,
			name: 'Second Member',
			avatar_url: null,
			handle: 'secondmember',
			rank: 'stand_staff',
		},
		{
			member_id: 4,
			name: 'Fourth Member',
			avatar_url: null,
			handle: 'fourthmember',
			rank: 'member',
		},
	])),
];

const meta: Meta<typeof AddStaffDialog> = {
	title: 'Dashboard/Events/AddStaffDialog',
	component: AddStaffDialog,
	// The search's answer is shared data, not a story: every part that opens this dialog or searches a host answers it.
	excludeStories: ['HOST_SEARCH_ANSWERS'],
	parameters: {
		layout: 'padded',
		// The member search reads a query.
		dashboard: true,
		msw: HOST_SEARCH_ANSWERS,
		docs: {
			description: {
				component: 'The dialog "Staff toevoegen" of a con: a member found by name, or someone without an account as just a name. It only picks the person; the form or the "Staff" tab that opens it saves them.',
			},
			story: {
				inline: false,
				height: '36rem',
			},
		},
	},
	args: {
		open: true,
		takenMemberIds: [2],
		isPending: false,
		onClose: fn(),
		onConfirm: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof AddStaffDialog>;

export const Default: Story = {};
