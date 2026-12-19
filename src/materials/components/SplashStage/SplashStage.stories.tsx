// Storybook stories for SplashStage: Amelia who hops, waves and says hoi (Default), and who stands still (Still).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import SplashStage from './SplashStage';

const meta: Meta<typeof SplashStage> = {
	title: 'Components/SplashStage',
	component: SplashStage,
	parameters: {
		// The scene fills what it stands in; here that is empty.
		stage: true,
		docs: {
			description: {
				component: 'The scene the app opens with: Amelia in a white circle before the gold lines. With a greeting she waves and says it. The splash screen and signing in inside the app stand on it.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof SplashStage>;

export const Default: Story = {
	args: {
		greeting: 'Hoi Name!',
	},
};

export const Still: Story = {};
