// Storybook stories for HintsHead: the head above the hints at the start of a round, with the hints open and "Verberg"
// to close them all at once (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import HintsHead from './HintsHead';

const meta: Meta<typeof HintsHead> = {
	title: 'Dashboard/Pictionary/HintsHead',
	component: HintsHead,
	parameters: {
		layout: 'padded',
		fullScreenTool: true,
		column: 8,
		docs: {
			description: {
				component: 'The head above the hints of Anime Pictionary, at the start of a round and during it: what the hints are for, with the button that hides every hint at once and shows them again, so the audience cannot read them from the screen.',
			},
		},
	},
	args: {
		value: 'Kies de hint die je tekent',
		isShowingHints: true,
		onHintsToggle: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof HintsHead>;

export const Default: Story = {};
