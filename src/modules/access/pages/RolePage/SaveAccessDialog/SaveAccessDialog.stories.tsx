import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import SaveAccessDialog from './SaveAccessDialog';

const meta: Meta<typeof SaveAccessDialog> = {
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

type Story = StoryObj<typeof SaveAccessDialog>;

export const Default: Story = {};

export const TakingAway: Story = {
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
