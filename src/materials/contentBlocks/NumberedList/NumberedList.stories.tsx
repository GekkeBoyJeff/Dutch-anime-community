// Storybook stories for the NumberedList block. Default shows it as a new block starts in the page editor (its
// startProps).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import NumberedList from './NumberedList';
import { numberedListEditor } from './NumberedList.editor';

const meta: Meta<typeof NumberedList> = {
	title: 'ContentBlocks/Lijsten/NumberedList',
	component: NumberedList,
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: 'A head with a numbered list under it in the same section, two to a row from the tablet up, each item on a hairline, such as the house rules of Regels en veiligheid.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof NumberedList>;

export const Default: Story = {
	args: numberedListEditor.startProps,
};
