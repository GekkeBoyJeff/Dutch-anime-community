import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import SplashScreen from './SplashScreen';

const meta: Meta<typeof SplashScreen> = {
	title: 'Dashboard/SplashScreen',
	component: SplashScreen,
	parameters: {
		layout: 'fullscreen',
		installedApp: true,
		docs: {
			story: {
				inline: false,
				height: '52rem',
			},
		},
	},
	args: {
		firstName: 'Name',
	},
};

export default meta;

type Story = StoryObj<typeof SplashScreen>;

export const Default: Story = {};

export const SignedOut: Story = {
	args: {
		firstName: undefined,
		isSignedOut: true,
	},
};
