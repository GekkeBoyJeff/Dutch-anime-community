import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import PrintHead from './PrintHead';

const meta: Meta<typeof PrintHead> = {
	title: 'Dashboard/PrintHead',
	component: PrintHead,
};

export default meta;

type Story = StoryObj<typeof PrintHead>;

export const Default: Story = {
	args: {
		text: 'Jaaroverzicht 2026',
	},
};
