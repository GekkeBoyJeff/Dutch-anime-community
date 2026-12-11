// Storybook stories for ConStaffPerson: one person of the con's staff as the con's "Overzicht" lists them, with what
// they do on each day under their name (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import ConStaffPerson from './ConStaffPerson';

const meta: Meta<typeof ConStaffPerson> = {
	title: 'Dashboard/Events/ConStaffPerson',
	component: ConStaffPerson,
	parameters: {
		layout: 'padded',
		column: 4,
		docs: {
			description: {
				component: 'One person of the con\'s staff in a row on the con\'s "Overzicht": their photo (or Amelia), and their name over what they do there.',
			},
		},
	},
	args: {
		name: 'Second Member',
		role: 'Vrijdag 10:00 – 14:00 · zaterdag Kan niet',
	},
};

export default meta;

type Story = StoryObj<typeof ConStaffPerson>;

export const Default: Story = {};
