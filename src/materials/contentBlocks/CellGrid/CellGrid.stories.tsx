// Storybook stories for the CellGrid block: Default is the grid of Over DAC and Partners, OnHome the single row on
// Home.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import CellGrid from './CellGrid';
import { cellGridEditor } from './CellGrid.editor';

const meta: Meta<typeof CellGrid> = {
	title: 'ContentBlocks/Kaarten/CellGrid',
	component: CellGrid,
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: 'Hier waren we: the cons DAC was at, each with its name and what DAC does there, and a last cell for organisers. Four in a row, or one row on Home.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof CellGrid>;

export const Default: Story = {
	args: cellGridEditor.startProps,
};

export const OnHome: Story = {
	args: {
		...cellGridEditor.startProps,
		layout: 'strip',
	},
};
