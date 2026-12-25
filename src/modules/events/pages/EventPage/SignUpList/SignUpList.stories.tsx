import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { MEETUP_PEOPLE } from '@/modules/events/eventsStoryData';

import SignUpList from './SignUpList';

const meta: Meta<typeof SignUpList> = {
	title: 'Dashboard/Events/SignUpList',
	component: SignUpList,
	args: {
		eventName: 'Meetup Utrecht',
		limit: 4,
		items: MEETUP_PEOPLE,
	},
};

export default meta;

type Story = StoryObj<typeof SignUpList>;

export const Default: Story = {};
