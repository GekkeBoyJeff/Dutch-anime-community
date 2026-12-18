// Storybook stories for ConOverview: the con's "Overzicht" on its day, with how full the roster is and how much is
// packed, the facts of the day, a gap and a thing not packed under "Te regelen", and the first of the staff (Default);
// and the same con as a draft without a photo, with what it still needs before it can be published (Draft). On a phone
// "Te regelen" comes first.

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
				component: 'The "Overzicht" tab of a con, for the event team: at a glance how full the roster is and how much is packed, the facts of the day, what still needs arranging (a request, a gap, things not packed) and the first of the staff; for a draft also what it still needs before it can be published.',
			},
		},
	},
	args: {
		edition: CON_TODAY,
		contactName: 'Name Surname',
	},
};

export default meta;

type Story = StoryObj<typeof ConOverview>;

export const Default: Story = {};

export const Draft: Story = {
	args: {
		edition: {
			...CON_TODAY,
			loaded: {
				...CON_TODAY.loaded,
				event: {
					...CON_TODAY.loaded.event,
					status: 'concept',
					photo_path: null,
				},
			},
		},
	},
};
