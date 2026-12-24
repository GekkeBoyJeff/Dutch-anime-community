import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { CON_TODAY } from '@/modules/events/eventsStoryData';

import ConOverview from './ConOverview';

const meta: Meta<typeof ConOverview> = {
	title: 'Dashboard/Events/ConOverview',
	component: ConOverview,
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
