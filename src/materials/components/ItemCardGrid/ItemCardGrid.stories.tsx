import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { demoImage } from '@/materials/basics/Media/Media.stories';

import ItemCardGrid from './ItemCardGrid';

const articleItems = [
	{
		id: 'a1',
		title: 'Getting started with the design system',
		text: 'A tour of the tokens, primitives and blocks.',
		media: demoImage,
		tag: 'Guides',
		category: 'guides',
		startDate: '2026-05-02',
	},
	{
		id: 'a2',
		title: 'Theming with colorsets',
		text: 'How light and dark cascade without a colour prop.',
		media: demoImage,
		tag: 'Theming',
		category: 'theming',
		startDate: '2026-04-18',
	},
	{
		id: 'a3',
		title: 'Writing accessible cards',
		text: 'Whole-card links, focus order and reduced motion.',
		media: demoImage,
		tag: 'A11y',
		category: 'a11y',
		startDate: '2026-03-09',
	},
	{
		id: 'a4',
		title: 'Composing content blocks',
		text: 'How sections, blocks and pages fit together.',
		media: demoImage,
		tag: 'Guides',
		category: 'guides',
		startDate: '2026-02-21',
	},
];

const meta: Meta<typeof ItemCardGrid> = {
	title: 'Components/ItemCardGrid',
	component: ItemCardGrid,
	parameters: {
		docs: { description: { component: 'A grid of cards with optional category filters, a search box, a sort dropdown and page numbers. All filtering and paging happens on the items passed in.' } },
	},
};

export default meta;

type Story = StoryObj<typeof ItemCardGrid>;

export const Default: Story = {
	args: {
		variant: 'article',
		items: articleItems,
		filters: [
			{
				label: 'Guides',
				value: 'guides',
				count: 2,
			},
			{
				label: 'Theming',
				value: 'theming',
				count: 1,
			},
			{
				label: 'Accessibility',
				value: 'a11y',
				count: 1,
			},
		],
		isSearchable: true,
		sortOptions: [
			{ label: 'Newest', value: 'recent' },
			{ label: 'Oldest', value: 'oldest' },
			{ label: 'Title', value: 'title' },
		],
		columns: 3,
	},
};

export const Paginated: Story = {
	...Default,
	args: {
		...Default.args,
		pageSize: 2,
	},
};

export const PlainList: Story = {
	...Default,
	args: {
		...Default.args,
		filters: [],
		isSearchable: false,
		sortOptions: [],
	},
};

export const LinkVariant: Story = {
	...Default,
	args: {
		...Default.args,
		variant: 'link',
		items: [
			{
				id: 'l1',
				title: 'Documentation',
				text: 'Guides, references and recipes.',
				url: '#',
			},
			{
				id: 'l2',
				title: 'Showcase',
				text: 'See what others built.',
				url: '#',
			},
			{
				id: 'l3',
				title: 'Community',
				text: 'Join the discussion.',
				url: '#',
			},
		],
		filters: [],
		isSearchable: false,
		sortOptions: [],
	},
};
