// Storybook stories for the StatusTable block. Default shows it as a new block starts in the page editor (its
// startProps).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import StatusTable from './StatusTable';
import { statusTableEditor } from './StatusTable.editor';

const meta: Meta<typeof StatusTable> = {
	title: 'ContentBlocks/Lijsten/StatusTable',
	component: StatusTable,
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: 'What is open now on Help mee: a table of the teams volunteers can help in, what you do there and whether each team takes people now (`open`, set per team by the editor), with a link to sign up where that is possible.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof StatusTable>;

export const Default: Story = {
	args: statusTableEditor.startProps,
};
