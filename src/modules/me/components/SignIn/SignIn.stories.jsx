import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import SignIn from './SignIn';

import './SignIn.scss';

const meta: Meta<typeof SignIn> = {
	title: 'Site/SignIn',
	component: SignIn,
	parameters: {
		layout: 'fullscreen',
	},
};

export default meta;

type Story = StoryObj<typeof SignIn>;

export const Default: Story = {};
