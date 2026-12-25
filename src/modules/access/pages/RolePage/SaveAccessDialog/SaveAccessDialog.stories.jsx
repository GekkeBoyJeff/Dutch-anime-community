import { fn } from 'storybook/test';

import SaveAccessDialog from './SaveAccessDialog';

const meta = {
	title: 'Dashboard/Access/SaveAccessDialog',
	component: SaveAccessDialog,
	parameters: {
		docs: {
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
					id: 53,
					module: 'content',
					rank: 'yakuza',
					internal_role: null,
					access: 'read',
				},
				name: 'Yakuza',
				to: 'edit',
				affected: {
					count: 3,
					people: [
						{ src: '/media/demo-avatar.jpg' },
						{},
						{},
					],
					kept: [],
				},
			},
		],
		isPending: false,
		onClose: fn(),
		onConfirm: fn(),
	},
};

export default meta;

export const Default = {};

export const TakingAway = {
	args: {
		items: [
			{
				cell: {
					id: 12,
					module: 'events',
					rank: 'stand_staff',
					internal_role: null,
					access: 'read',
				},
				name: 'Stand-staff',
				to: 'none',
				affected: {
					count: 23,
					people: [
						{ src: '/media/demo-avatar.jpg' },
						{},
						{},
						{ src: '/media/demo-avatar.jpg' },
						{},
					],
					kept: [
						{
							name: 'Name Surname',
							via: ['Redacteur'],
							access: 'edit',
						},
					],
				},
			},
		],
	},
};
