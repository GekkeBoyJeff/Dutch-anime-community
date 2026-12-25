import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import StatusTable from './StatusTable';
import { statusTableEditor } from './StatusTable.editor';

const meta: Meta<typeof StatusTable> = {
	title: 'ContentBlocks/Lijsten/StatusTable',
	component: StatusTable,
	parameters: {
		layout: 'fullscreen',
	},
};

export default meta;

type Story = StoryObj<typeof StatusTable>;

export const Default: Story = {
	args: statusTableEditor.startProps,
};
