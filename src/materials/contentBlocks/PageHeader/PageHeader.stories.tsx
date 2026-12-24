import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import PageHeader from './PageHeader';
import { pageHeaderEditor } from './PageHeader.editor';

const meta: Meta<typeof PageHeader> = {
	title: 'ContentBlocks/Koppen/PageHeader',
	component: PageHeader,
	parameters: {
		layout: 'fullscreen',
	},
};

export default meta;

type Story = StoryObj<typeof PageHeader>;

export const Default: Story = {
	args: pageHeaderEditor.startProps,
};
