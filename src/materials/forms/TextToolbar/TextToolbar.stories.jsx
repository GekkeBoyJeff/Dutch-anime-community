import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import TextToolbar from './TextToolbar';

const meta: Meta<typeof TextToolbar> = {
	title: 'Forms/TextToolbar',
	component: TextToolbar,
	args: {
		isLinkOpen: false,
		onLinkOpenChange: fn(),
		onChange: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof TextToolbar>;

export const Default: Story = {};

export const WithItems: Story = {
	args: {
		items: [
			{
				value: 'Tussenkop',
				position: 'start',
				onClick: fn(),
			},
			{
				value: 'Naam',
				icon: 'plus',
				onClick: fn(),
			},
		],
	},
};

export const Plain: Story = {
	args: {
		variant: 'plain',
	},
};
