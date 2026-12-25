import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import CardPhotoField from './CardPhotoField';

const meta: Meta<typeof CardPhotoField> = {
	title: 'Dashboard/Me/CardPhotoField',
	component: CardPhotoField,
	parameters: {
		dashboardPanel: true,
	},
	args: {
		value: 'discord',
		discordPhotoUrl: '/media/demo-avatar.jpg',
		onValueChange: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof CardPhotoField>;

export const Default: Story = {};

export const Amelia: Story = {
	args: {
		value: 'amelia_waving',
	},
};
