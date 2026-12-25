import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import ConPracticalRow from './ConPracticalRow';

const meta: Meta<typeof ConPracticalRow> = {
	title: 'Dashboard/Events/ConPracticalRow',
	component: ConPracticalRow,
	args: {
		eventId: 3,
	},
};

export default meta;

type Story = StoryObj<typeof ConPracticalRow>;

export const Default: Story = {};
