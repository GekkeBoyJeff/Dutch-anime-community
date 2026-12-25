import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import DownloadRows from './DownloadRows';
import { downloadRowsEditor } from './DownloadRows.editor';

const meta: Meta<typeof DownloadRows> = {
	title: 'ContentBlocks/Lijsten/DownloadRows',
	component: DownloadRows,
	parameters: {
		layout: 'fullscreen',
	},
};

export default meta;

type Story = StoryObj<typeof DownloadRows>;

export const Default: Story = {
	args: downloadRowsEditor.startProps,
};
