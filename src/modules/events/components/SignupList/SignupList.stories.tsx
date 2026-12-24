import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { MEETUP_PEOPLE } from '@/modules/events/eventsStoryData';

import SignupList from './SignupList';

const meta: Meta<typeof SignupList> = {
	title: 'Dashboard/Events/SignupList',
	component: SignupList,
	args: {
		eventName: 'Meetup Utrecht',
		limit: 4,
		items: MEETUP_PEOPLE,
	},
};

export default meta;

type Story = StoryObj<typeof SignupList>;

export const Default: Story = {};
