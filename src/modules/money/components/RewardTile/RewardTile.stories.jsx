import { fn } from 'storybook/test';

import { SUPPORTER_REWARDS } from '@/modules/money/lib/supporterTiers';

import RewardTile from './RewardTile';

const [colours, voice, command, roles] = SUPPORTER_REWARDS;

const meta = {
	title: 'Components/RewardTile',
	component: RewardTile,
	parameters: {
		column: 4,
	},
	args: {
		...colours,
		memberName: 'Name Surname',
		isReached: true,
		onChoose: fn(),
	},
};

export default meta;

export const Default = {};

export const Voice = {
	args: { ...voice },
};

export const Command = {
	args: { ...command },
};

export const Roles = {
	args: { ...roles },
};

export const OutOfReach = {
	args: {
		...command,
		isReached: false,
	},
};
