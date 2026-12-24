import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import SplashStage from './SplashStage';

const meta: Meta<typeof SplashStage> = {
	title: 'Components/SplashStage',
	component: SplashStage,
	parameters: {
		// The scene fills what it stands in; here that is empty.
		stage: true,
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
