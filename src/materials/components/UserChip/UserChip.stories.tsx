import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import UserChip from './UserChip';

const meta: Meta<typeof UserChip> = {
	title: 'Components/UserChip',
	component: UserChip,
};

export default meta;

type Story = StoryObj<typeof UserChip>;

export const Default: Story = {
	args: {
		name: 'Name',
		avatarUrl: '/media/demo-avatar.jpg',
	},
};

