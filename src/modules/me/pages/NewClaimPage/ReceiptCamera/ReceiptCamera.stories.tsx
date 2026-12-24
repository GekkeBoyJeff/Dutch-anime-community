import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import ReceiptCamera from './ReceiptCamera';

const meta: Meta<typeof ReceiptCamera> = {
	title: 'Dashboard/Me/ReceiptCamera',
	component: ReceiptCamera,
	parameters: {
		layout: 'fullscreen',
		docs: {
			story: {
				inline: false,
				height: '44rem',
			},
		},
	},
	args: {
		onFile: fn(),
		onClose: fn(),
		onUnavailable: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof ReceiptCamera>;

export const Default: Story = {};
