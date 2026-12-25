import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import Switch from './Switch';

const meta: Meta<typeof Switch> = {
	title: 'Forms/Switch',
	component: Switch,
	args: {
		onCheckedChange: fn(),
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
