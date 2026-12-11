// Storybook stories for PostBodyEditor: the text of a news post with a paragraph, a heading and a list, with the bar of
// tools above it (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { NEWS_POST } from '@/materials/dashboard/content/PostPage/PostPage.stories';

import PostBodyEditor from './PostBodyEditor';

const meta: Meta<typeof PostBodyEditor> = {
	title: 'Dashboard/Content/PostBodyEditor',
	component: PostBodyEditor,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'The text of a post as it will be on the site: headings, paragraphs, lists and quotes, each with its mark in the margin. The bar above makes bold, italic, a link, a heading or a list; typing "/" in an empty line offers the same.',
			},
		},
	},
	args: {
		value: NEWS_POST.body,
		isEditable: true,
		onChange: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof PostBodyEditor>;

export const Default: Story = {};
