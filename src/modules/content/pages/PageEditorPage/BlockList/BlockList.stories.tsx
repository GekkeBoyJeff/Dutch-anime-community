import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { faqListEditor } from '@/materials/contentBlocks/FaqList/FaqList.editor';
import { BLOCK_MENU_ITEMS, HEADER_BLOCK, HOME_NAVIGATION, MEDIA_TEXT_BLOCK } from '@/modules/content/contentStoryData';
import { copyWithValueAt } from '@/modules/content/lib/blockValues';
import type { PageBlock } from '@/modules/content/lib/pageVersion';

import BlockList from './BlockList';

// "Vragen", the block the draft adds, as a new one starts: a link under its intro and four questions.
const FAQ_BLOCK: PageBlock = {
	id: 'vragen',
	block: 'FaqList',
	props: faqListEditor.startProps as PageBlock['props'],
};

// The blocks of the draft, in their order: "Tekst met beeld" has a new title and "Vragen" is new.
const DRAFT_BLOCKS: PageBlock[] = [
	HEADER_BLOCK,
	{
		...MEDIA_TEXT_BLOCK,
		props: copyWithValueAt(MEDIA_TEXT_BLOCK.props, 'heading.title', 'Anime is leuker samen.'),
	},
	FAQ_BLOCK,
];

// Home's footer as it is stored, which every page without its own follows. Its picture is a file of the site that
// Storybook serves.
const HOME_FOOTER: PageBlock['props'] = {
	brand: {
		title: 'Dutch Anime Community',
		src: '/media/dac-logo.svg',
	},
	about: 'De grootste anime community van Nederland. Gemaakt door vrijwilligers, sinds 2019.',
};

const meta: Meta<typeof BlockList> = {
	title: 'Dashboard/Content/BlockList',
	component: BlockList,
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
