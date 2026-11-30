// Storybook stories for the FaqList block. Default shows it as a new block starts in the page editor (its
// startProps).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import FaqList from './FaqList';
import { faqListEditor } from './FaqList.editor';

const meta: Meta<typeof FaqList> = {
	title: 'ContentBlocks/Lijsten/FaqList',
	component: FaqList,
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: 'The questions at the bottom of a page: the head with a link to ask more on columns 1–4, the questions on 6–12, each opening to its answer, with the first one open. A tablet and a phone put the questions under the head.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof FaqList>;

export const Default: Story = {
	args: faqListEditor.startProps,
};
