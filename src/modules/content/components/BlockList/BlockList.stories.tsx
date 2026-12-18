// Storybook stories for BlockList: the blocks of the page "Over DAC" in the page editor, between the menu bar and the
// footer that the page takes from Home, with "Tekst met beeld" chosen, for someone who may arrange them (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import type { MenuItem } from '@/materials/components/Menu/Menu';
import { faqListEditor } from '@/materials/contentBlocks/FaqList/FaqList.editor';
import { mediaTextEditor } from '@/materials/contentBlocks/MediaText/MediaText.editor';
import { pageHeaderEditor } from '@/materials/contentBlocks/PageHeader/PageHeader.editor';
import { copyWithValueAt } from '@/modules/content/lib/blockValues';
import type { PageBlock } from '@/modules/content/lib/pageVersion';

import BlockList from './BlockList';

// The head of the page, as a new "Paginakop" starts.
export const HEADER_BLOCK: PageBlock = {
	id: 'kop',
	block: 'PageHeader',
	props: pageHeaderEditor.startProps as PageBlock['props'],
};

// "Tekst met beeld" as it is live, as a new one starts.
export const MEDIA_TEXT_BLOCK: PageBlock = {
	id: 'community',
	block: 'MediaText',
	props: mediaTextEditor.startProps as PageBlock['props'],
};

// "Vragen", the block the draft adds, as a new one starts: a link under its intro and four questions.
export const FAQ_BLOCK: PageBlock = {
	id: 'vragen',
	block: 'FaqList',
	props: faqListEditor.startProps as PageBlock['props'],
};

// The blocks of the draft, in their order: "Tekst met beeld" has a new title and "Vragen" is new.
export const DRAFT_BLOCKS: PageBlock[] = [
	HEADER_BLOCK,
	{
		...MEDIA_TEXT_BLOCK,
		props: copyWithValueAt(MEDIA_TEXT_BLOCK.props, 'heading.title', 'Anime is leuker samen.'),
	},
	FAQ_BLOCK,
];

// The blocks as they are live.
export const LIVE_BLOCKS: PageBlock[] = [HEADER_BLOCK, MEDIA_TEXT_BLOCK];

// Home's menu bar and footer as they are stored, which every page without its own follows. Their pictures are files of
// the site that Storybook serves.
export const HOME_NAVIGATION: PageBlock['props'] = {
	brand: {
		title: 'Dutch Anime Community',
		src: '/media/dac-logo-cutout.svg',
	},
	login: {
		value: 'Inloggen',
		url: '/login',
	},
	items: [
		{
			value: 'Agenda',
			url: '/agenda',
		},
		{
			value: 'Over DAC',
			url: '/over-dac',
		},
		{
			value: 'Help mee',
			url: '/help-mee',
		},
	],
};

export const HOME_FOOTER: PageBlock['props'] = {
	brand: {
		title: 'Dutch Anime Community',
		src: '/media/dac-logo.svg',
	},
	about: 'De grootste anime community van Nederland. Gemaakt door vrijwilligers, sinds 2019.',
};

// The ⋯ menu of a block, as the editor builds it for a block in the middle of the page (keys as on a Mac).
export const BLOCK_MENU_ITEMS: MenuItem[] = [
	{
		label: 'Dupliceren',
		icon: 'copy',
		shortcut: '⌘D',
		onClick: fn(),
	},
	{
		label: 'Omhoog',
		icon: 'arrow-up',
		shortcut: '⌥↑',
		onClick: fn(),
	},
	{
		label: 'Omlaag',
		icon: 'arrow-down',
		shortcut: '⌥↓',
		onClick: fn(),
	},
	{
		label: 'Verbergen',
		icon: 'eye-off',
		onClick: fn(),
	},
	{
		label: 'Verwijderen',
		icon: 'trash',
		isDanger: true,
		shortcut: '⌫',
		onClick: fn(),
	},
];

const meta: Meta<typeof BlockList> = {
	title: 'Dashboard/Content/BlockList',
	component: BlockList,
	excludeStories: ['HEADER_BLOCK', 'MEDIA_TEXT_BLOCK', 'FAQ_BLOCK', 'DRAFT_BLOCKS', 'LIVE_BLOCKS', 'HOME_NAVIGATION', 'HOME_FOOTER', 'BLOCK_MENU_ITEMS'],
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'The blocks of a page on the left of the page editor, in their order on the page, between the menu bar and the footer: each to choose, to drag to another place or to change through its ⋯ menu, with "+ Blok hier" between two rows.',
			},
		},
	},
	args: {
		items: DRAFT_BLOCKS,
		selectedId: 'community',
		canArrange: true,
		navigation: {
			block: {
				id: 'navigation',
				block: 'Navigation',
				props: HOME_NAVIGATION,
			},
			isFollowingHome: true,
		},
		footer: {
			block: {
				id: 'footer',
				block: 'Footer',
				props: HOME_FOOTER,
			},
			isFollowingHome: true,
		},
		onSelect: fn(),
		onHover: fn(),
		onMove: fn(),
		getMenuItems: () => BLOCK_MENU_ITEMS,
		onMenu: fn(),
		onAdd: fn(),
		onInsert: fn(),
		onDropChange: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof BlockList>;

export const Default: Story = {};
