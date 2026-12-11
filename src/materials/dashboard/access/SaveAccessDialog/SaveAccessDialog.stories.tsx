// Storybook stories for SaveAccessDialog: two changes of the access table waiting to be saved, one for a rank that
// affects twelve members and one for an internal role that nobody holds yet (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import SaveAccessDialog from './SaveAccessDialog';

const meta: Meta<typeof SaveAccessDialog> = {
	title: 'Dashboard/Access/SaveAccessDialog',
	component: SaveAccessDialog,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'The dialog before "Opslaan" on "Beheer › Rollen": every change of the access table, with who it affects (how many, and the first few faces). The page loads who each change affects before it opens the dialog.',
			},
			story: {
				inline: false,
				height: '32rem',
			},
		},
	},
	args: {
		items: [
			{
				cell: {
					id: 41,
					module: 'money',
					rank: 'yakuza',
					internal_role: null,
					access: 'none',
				},
				name: 'Yakuza · Geld',
				to: 'read',
				affected: {
					count: 12,
					people: [
						{ src: '/media/demo-avatar.jpg' },
						{},
						{ src: '/media/demo-avatar.jpg' },
						{},
						{ src: '/media/demo-avatar.jpg' },
					],
				},
			},
			{
				cell: {
					id: 87,
					module: 'members',
					rank: null,
					internal_role: 'treasurer',
					access: 'none',
				},
				name: 'Penningmeester · Leden',
				to: 'read',
				affected: {
					count: 0,
					people: [],
				},
			},
		],
		isPending: false,
		onClose: fn(),
		onConfirm: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof SaveAccessDialog>;

export const Default: Story = {};
