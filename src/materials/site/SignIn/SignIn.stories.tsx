// Storybook stories for SignIn: the head of "Inloggen" for a visitor who is not signed in, with the Discord button and
// the way to the server (Default). Storybook keeps no session, so it asks nothing; the story's address carries no
// ?error=, so the line that signing in failed does not show.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import SignIn from './SignIn';

import './SignIn.scss';

const meta: Meta<typeof SignIn> = {
	title: 'Site/SignIn',
	component: SignIn,
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: 'The head of "Inloggen": what signing in gives, the Discord button and what DAC asks for, the way to the Discord server for whoever is not a member yet, and beside it the empty member card that signing in fills. "Inloggen met Discord" leaves Storybook for an address that does not exist.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof SignIn>;

export const Default: Story = {};
