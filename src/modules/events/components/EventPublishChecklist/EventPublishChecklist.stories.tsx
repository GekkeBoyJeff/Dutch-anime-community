import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import EventPublishChecklist from './EventPublishChecklist';

const meta: Meta<typeof EventPublishChecklist> = {
	title: 'Dashboard/Events/EventPublishChecklist',
	component: EventPublishChecklist,
	parameters: {
		column: 5,
	},
	args: {
		kind: 'meetup',
		missing: {
			whenAndWhere: false,
			photo: true,
		},
		spots: '10',
		layout: 'card',
	},
};

export default meta;

type Story = StoryObj<typeof EventPublishChecklist>;

export const Default: Story = {};

export const List: Story = {
	args: {
		spots: undefined,
		layout: 'list',
	},
};
