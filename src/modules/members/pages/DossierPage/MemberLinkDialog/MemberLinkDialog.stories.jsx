import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';
import { fn } from 'storybook/test';

import { DOSSIER_MEMBER } from '@/modules/members/membersStoryData';

import MemberLinkDialog from './MemberLinkDialog';

// The members "Met wie" finds, as the members table gives them: one in the server, one who left it.
const FOUND_MEMBERS = [
	{
		id: 4,
		display_name: null,
		discord_name: 'Fourth Member',
		discord_handle: 'fourthmember',
		discord_avatar_url: null,
		in_server: false,
	},
	{
		id: 2,
		display_name: 'Second',
		discord_name: 'Second Member',
		discord_handle: 'secondmember',
		discord_avatar_url: null,
		in_server: true,
	},
];

const meta: Meta<typeof MemberLinkDialog> = {
	title: 'Dashboard/Members/MemberLinkDialog',
	component: MemberLinkDialog,
	parameters: {
		dashboard: true,
		msw: [
			http.get('*/rest/v1/members', () => HttpResponse.json(FOUND_MEMBERS)),
			http.post('*/rest/v1/member_links', () => new HttpResponse(null, { status: 201 })),
		],
		docs: {
			story: {
				inline: false,
				height: '48rem',
			},
		},
	},
	args: {
		member: DOSSIER_MEMBER,
		onClose: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof MemberLinkDialog>;

export const Default: Story = {};
