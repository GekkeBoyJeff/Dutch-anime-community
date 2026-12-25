import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import type { AvatarSize } from '@/types/shapes';

import Avatar from './Avatar';

// The five sizes, smallest first, for the size control.
const SIZES: AvatarSize[] = [24, 32, 40, 48, 64];

const meta: Meta<typeof Avatar> = {
	title: 'Basics/Avatar',
	component: Avatar,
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
		name: 'Name Surname',
		alt: 'Name Surname',
		size: 40,
	},
};
