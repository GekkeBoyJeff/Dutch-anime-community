import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Switch from './Switch';

const meta: Meta<typeof Switch> = {
	title: 'Forms/Switch',
	component: Switch,
	parameters: {
		docs: {
			description: {
				component:
					'An on/off setting as a settings row: the label and a line on what it does, with the switch on the right.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof Switch>;

export const Default: Story = {
	args: {
		label: 'Enquêtes',
		description: 'Als er een nieuwe voor je klaarstaat',
		checked: true,
	},
};
