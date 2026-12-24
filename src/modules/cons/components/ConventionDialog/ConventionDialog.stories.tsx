import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import ConventionDialog from './ConventionDialog';

const meta: Meta<typeof ConventionDialog> = {
	title: 'Dashboard/Cons/ConventionDialog',
	component: ConventionDialog,
	parameters: {
		docs: {
			story: {
				inline: false,
				height: '58rem',
			},
		},
	},
	args: {
		isPending: false,
		onClose: fn(),
		onConfirm: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof ConventionDialog>;

export const Default: Story = {};

export const Edit: Story = {
	args: {
		convention: {
			name: 'Dutch Comic Con',
			shortName: 'DCC',
			colour: 'plum',
			logo: {
				path: 'logo.svg',
				previewUrl: '/media/dac-logo-cutout.svg',
			},
			activities: ['stand', 'events'],
			place: 'Jaarbeurs Utrecht',
			editionsPerYear: 2,
			website: 'dutchcomiccon.com',
			contactMemberId: 1,
		},
		editors: [
			{
				memberId: 1,
				name: 'Name Surname',
			},
			{
				memberId: 2,
				name: 'Other Name',
			},
		],
		onDelete: fn(),
	},
};
