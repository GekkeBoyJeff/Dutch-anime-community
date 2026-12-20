// Storybook stories for SplashScreen: what the installed app shows while it opens, for who is signed in (Default) and for
// who is not (SignedOut), whose stage stays. Storybook is no installed app, so the story shows it with installedApp.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import SplashScreen from './SplashScreen';

const meta: Meta<typeof SplashScreen> = {
	title: 'Dashboard/SplashScreen',
	component: SplashScreen,
	parameters: {
		layout: 'fullscreen',
		installedApp: true,
		docs: {
			description: {
				component: 'What the installed app shows while it opens: Amelia who says hoi, and after two seconds the dashboard. A tap skips it.',
			},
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
