// Storybook stories for AnimePoster: Attack on Titan with its three hints, ready to draw (Default). With fewer hints
// (`hintCount` in the controls) it turns grey and cannot be chosen.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { ATTACK_ON_TITAN } from '@/materials/dashboard/pictionary/AnimeStack/AnimeStack.stories';

import AnimePoster from './AnimePoster';

const meta: Meta<typeof AnimePoster> = {
	title: 'Dashboard/Pictionary/AnimePoster',
	component: AnimePoster,
	parameters: {
		layout: 'padded',
		column: 3,
		docs: {
			description: {
				component: 'One anime to choose in a grid of covers, such as what a search found: its cover with how many of its three hints it has, and under it its title and facts. Without all three hints it is grey and cannot be chosen.',
			},
		},
	},
	args: {
		anime: ATTACK_ON_TITAN,
		hintCount: 3,
		onChoose: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof AnimePoster>;

export const Default: Story = {};
