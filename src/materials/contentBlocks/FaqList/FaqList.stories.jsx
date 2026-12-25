import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import FaqList from './FaqList';
import { faqListEditor } from './FaqList.editor';

const meta: Meta<typeof FaqList> = {
	title: 'ContentBlocks/Lijsten/FaqList',
	component: FaqList,
	parameters: {
		layout: 'fullscreen',
	},
};

export default meta;

type Story = StoryObj<typeof FaqList>;

export const Default: Story = {
	args: faqListEditor.startProps,
};
