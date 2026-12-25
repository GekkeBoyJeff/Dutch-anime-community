import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import NumberedList from './NumberedList';
import { numberedListEditor } from './NumberedList.editor';

const meta: Meta<typeof NumberedList> = {
	title: 'ContentBlocks/Lijsten/NumberedList',
	component: NumberedList,
	parameters: {
		layout: 'fullscreen',
	},
};

export default meta;

type Story = StoryObj<typeof NumberedList>;

export const Default: Story = {
	args: numberedListEditor.startProps,
};
