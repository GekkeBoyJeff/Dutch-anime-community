import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import UserChip from './UserChip';

const meta: Meta<typeof UserChip> = {
	title: 'Components/UserChip',
	component: UserChip,
	parameters: {
		docs: {
			description: {
				component: 'A member as a chip: photo, name, an optional line under the name, and in the full layout a chevron to a menu. By default only the photo shows on a phone.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof UserChip>;

export const Default: Story = {
	args: {
		name: 'Name',
		avatarUrl: '/media/demo-avatar.jpg',
	},
};

