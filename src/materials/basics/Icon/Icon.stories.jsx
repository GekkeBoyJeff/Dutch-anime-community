import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Icon, { ICON_NAMES } from './Icon';

const meta: Meta<typeof Icon> = {
	title: 'Basics/Icon',
	component: Icon,
	argTypes: {
		name: {
			control: 'select',
			options: ICON_NAMES,
		},
	},
};

export default meta;

type Story = StoryObj<typeof Icon>;

export const Default: Story = {
	args: {
		name: 'arrow-right',
	},
};
