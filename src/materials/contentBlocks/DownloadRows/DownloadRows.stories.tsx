// Storybook stories for the DownloadRows block. Default shows it as a new block starts in the page editor (its
// startProps).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import DownloadRows from './DownloadRows';
import { downloadRowsEditor } from './DownloadRows.editor';

const meta: Meta<typeof DownloadRows> = {
	title: 'ContentBlocks/Lijsten/DownloadRows',
	component: DownloadRows,
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: 'Logo and photos for the press, as two rows with a download each: the logo on a light, a dark and a warm background, and a preview of the photos. A Paper section on Contact.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof DownloadRows>;

export const Default: Story = {
	args: downloadRowsEditor.startProps,
};
