// Storybook stories for RewardTile: each of the four rewards in colour (Default, Voice, Command, Roles), and one the amount
// does not reach (OutOfReach).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { SUPPORTER_REWARDS } from '@/modules/money/lib/supporterTiers';

import RewardTile from './RewardTile';

const [colours, voice, command, roles] = SUPPORTER_REWARDS;

const meta: Meta<typeof RewardTile> = {
	title: 'Components/RewardTile',
	component: RewardTile,
	parameters: {
		column: 4,
		docs: { description: { component: 'One thing a supporter gets, on "Steun DAC", with a picture of it: in colour once the chosen amount gives it. A press chooses its tier.' } },
	},
	args: {
		...colours,
		memberName: 'Name Surname',
		isReached: true,
		onChoose: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof RewardTile>;

export const Default: Story = {};

export const Voice: Story = {
	args: { ...voice },
};

export const Command: Story = {
	args: { ...command },
};

export const Roles: Story = {
	args: { ...roles },
};

export const OutOfReach: Story = {
	args: {
		...command,
		isReached: false,
	},
};
