import { fn } from 'storybook/test';

import PageEditorBar from './PageEditorBar';

const meta = {
	title: 'Dashboard/Content/PageEditorBar',
	component: PageEditorBar,
	args: {
		title: 'Over DAC',
		status: { value: 'Concept · opgeslagen 14:02' },
		device: 'computer',
		onDeviceChange: fn(),
		canUndo: true,
		canRedo: false,
		onUndo: fn(),
		onRedo: fn(),
		isSettingsOpen: false,
		onSettings: fn(),
		isPageOnly: false,
		onPageOnlyChange: fn(),
		actions: [
			{
				value: 'Ter goedkeuring',
				icon: 'send',
				onClick: fn(),
			},
		],
	},
};

export default meta;

export const Default = {};

export const Waiting = {
	args: {
		status: {
			value: 'Wacht op jou',
			tone: 'yellow',
		},
		canUndo: false,
		actions: [
			{
				value: 'Terugsturen',
				variant: 'outline',
				onClick: fn(),
			},
			{
				value: 'Goedkeuren en publiceren',
				onClick: fn(),
			},
		],
	},
};
