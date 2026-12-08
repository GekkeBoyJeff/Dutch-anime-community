// Storybook stories for Icon: one icon, picked by name from all of them in the controls.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Icon, { ICON_NAMES } from './Icon';

const meta: Meta<typeof Icon> = {
	title: 'Basics/Icon',
	component: Icon,
	parameters: {
		docs: {
			description: {
				component:
					'One icon, picked by name. It takes the colour and size of the text around it and is hidden from screen readers.',
			},
		},
	},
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
