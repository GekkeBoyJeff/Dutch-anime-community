import { fn } from 'storybook/test';

import PictionaryFrame from './PictionaryFrame';

const meta = {
	title: 'Dashboard/Pictionary/PictionaryFrame',
	component: PictionaryFrame,
	parameters: {
		layout: 'fullscreen',
		fullScreenTool: true,
	},
	args: {
		bar: {
			screenStatus: 'connected',
			onScreenOpen: fn(),
		},
		children: 'De bibliotheek met alle anime en hun hints.',
	},
};

export default meta;

export const Default = {};
