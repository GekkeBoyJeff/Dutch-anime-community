import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import AmountPicker from './AmountPicker';

const meta: Meta<typeof AmountPicker> = {
	title: 'Components/AmountPicker',
	component: AmountPicker,
	args: {
		value: {
			option: 'kaikei',
			ownAmount: '',
		},
		onValueChange: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof AmountPicker>;

export const Default: Story = {};

export const Own: Story = {
	args: {
		value: {
			option: 'own',
			ownAmount: '20',
		},
	},
};
