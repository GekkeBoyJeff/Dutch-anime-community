// Storybook stories for StatusBarFill: the strip behind a phone's status bar, which has no height in a browser.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import StatusBarFill from './StatusBarFill';

const meta: Meta<typeof StatusBarFill> = {
	title: 'Basics/StatusBarFill',
	component: StatusBarFill,
	parameters: {
		docs: { description: { component: 'A strip in the page colour behind the status bar of a phone that runs the site as an installed app. Without a status bar, as here, it has no height.' } },
	},
};

export default meta;

type Story = StoryObj<typeof StatusBarFill>;

export const Default: Story = {
	args: {},
};
