import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import WarnStatus from './WarnStatus';

const meta: Meta<typeof WarnStatus> = {
	title: 'Dashboard/WarnStatus',
	component: WarnStatus,
};

export default meta;

type Story = StoryObj<typeof WarnStatus>;

export const Default: Story = {
	args: {
		status: '1 gele warn',
		tone: 'yellow',
		yellow: 1,
		red: 0,
	},
};

export const OneRed: Story = {
	args: {
		status: '1 rode warn',
		tone: 'red',
		yellow: 0,
		red: 1,
	},
};

export const Banned: Story = {
	args: {
		status: 'Gebannen',
		tone: 'red',
		yellow: 0,
		red: 3,
	},
};
