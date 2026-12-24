import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import PictionarySettingsDialog from './PictionarySettingsDialog';

const meta: Meta<typeof PictionarySettingsDialog> = {
	title: 'Dashboard/Pictionary/PictionarySettingsDialog',
	component: PictionarySettingsDialog,
	parameters: {
		fullScreenTool: true,
		docs: {
			story: {
				inline: false,
				height: '44rem',
			},
		},
	},
	args: {
		open: true,
		settings: {
			roundSeconds: 90,
			drawingPlace: 'screen',
			eventId: 7,
		},
		events: [
			{
				id: 7,
				name: 'Story Con',
				label: 'Story Con · za 7 mrt',
				isToday: false,
			},
			{
				id: 8,
				name: 'Winter Con',
				label: 'Winter Con · za 21 nov',
				isToday: false,
			},
		],
		eventId: 7,
		onSettingsChange: fn(),
		onScreenOpen: fn(),
		onClose: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof PictionarySettingsDialog>;

export const Default: Story = {};
