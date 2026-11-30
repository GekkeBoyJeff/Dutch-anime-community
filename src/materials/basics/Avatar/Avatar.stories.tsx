import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Avatar from './Avatar';
import type { AvatarSize } from './Avatar';

// The five sizes, smallest first, for the size control.
const SIZES: AvatarSize[] = [24, 32, 40, 48, 64];

const meta: Meta<typeof Avatar> = {
	title: 'Basics/Avatar',
	component: Avatar,
	parameters: {
		docs: {
			description: {
				component: 'A member\'s round photo, or Amelia when they have none or keep theirs hidden.',
			},
		},
	},
	argTypes: {
		size: {
			control: 'inline-radio',
			options: SIZES,
		},
	},
};

export default meta;

type Story = StoryObj<typeof Avatar>;

export const Default: Story = {
	args: {
		src: '/media/demo-avatar.jpg',
		alt: 'Name Surname',
		size: 40,
	},
};
