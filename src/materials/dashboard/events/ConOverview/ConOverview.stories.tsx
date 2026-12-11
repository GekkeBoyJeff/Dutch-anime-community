// Storybook stories for ConOverview: the con's "Overzicht" on its day, with how full the roster is and how much is
// packed, the facts of the day, a gap and a thing not packed under "Te regelen", and the first of the staff (Default).
// On a phone "Te regelen" comes first.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { CON_TODAY } from '@/materials/dashboard/start/ConDay/ConDay.stories';

import ConOverview from './ConOverview';

const meta: Meta<typeof ConOverview> = {
	title: 'Dashboard/Events/ConOverview',
	component: ConOverview,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'The "Overzicht" tab of a con, for the event team: at a glance how full the roster is and how much is packed, the facts of the day, what still needs arranging (a request, a gap, things not packed) and the first of the staff.',
			},
		},
	},
	args: {
		convention: CON_TODAY,
		contactName: 'Name Surname',
	},
};

export default meta;

type Story = StoryObj<typeof ConOverview>;

export const Default: Story = {};
