import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { BACK_TO_GAME } from '@/modules/pictionary/components/PictionaryBar/PictionaryBar';

import PictionaryFrame from './PictionaryFrame';

const meta: Meta<typeof PictionaryFrame> = {
	title: 'Dashboard/Pictionary/PictionaryFrame',
	component: PictionaryFrame,
	parameters: {
		layout: 'fullscreen',
		fullScreenTool: true,
	},
	args: {
		bar: {
			action: BACK_TO_GAME,
			screenStatus: 'connected',
			onScreenOpen: fn(),
		},
		children: 'De bibliotheek met alle anime en hun hints.',
	},
};

export default meta;

type Story = StoryObj<typeof PictionaryFrame>;

export const Default: Story = {};
