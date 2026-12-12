// Storybook stories for Menu: a ⋯ menu of actions and links, a choice, a panel of tiles and a choice of colours.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Menu from './Menu';

const meta: Meta<typeof Menu> = {
	title: 'Components/Menu',
	component: Menu,
	parameters: {
		docs: {
			description: {
				component:
					'The ⋯ menu with the actions on a row, the last one red when it removes something, each with the key that does the same on the right when there is one. With a `value` it is a choice, the picked item with a tick. With `isAtPointer` it opens from its top-left corner, like the menu of a right-click. With `layout: tiles` the items are tiles, the icon above the name, the page you are on marked: the panel of pages or actions at the bottom of a phone. With `isContextMenu` it opens when its element is held a little longer than a tap, or right-clicked, instead of on a click; with the finger still down, sliding onto an item highlights it and letting go chooses it. With `anchor` it opens against another element than its own, such as the row of tabs a tab is in. Items with a `color` are swatches, for a choice of colours.',
			},
			// An open menu floats over the page, so each story gets its own frame on the docs page.
			story: {
				inline: false,
				iframeHeight: 240,
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof Menu>;

export const Default: Story = {
	args: {
		open: true,
		items: [
			{
				label: 'Aanpassen',
				icon: 'edit',
				url: '/dashboard/evenementen/plannen/?id=1',
			},
			{
				label: 'Dupliceren',
				icon: 'copy',
				shortcut: '⌘D',
				url: '/dashboard/evenementen/plannen/?kopie=1',
			},
			{
				label: 'Verwijderen',
				icon: 'trash',
				isDanger: true,
				shortcut: '⌫',
			},
		],
	},
};

export const Choice: Story = {
	args: {
		open: true,
		value: 'Lezen',
		items: [
			{ label: 'Bewerken' },
			{ label: 'Lezen' },
			{ label: 'Geen toegang' },
		],
	},
};

export const Tiles: Story = {
	args: {
		open: true,
		layout: 'tiles',
		items: [
			{
				label: 'Pagina’s',
				icon: 'file',
				url: '/dashboard/inhoud/',
				ariaCurrent: 'page',
			},
			{
				label: 'Posts',
				icon: 'edit',
				url: '/dashboard/inhoud/posts/',
				count: 2,
			},
			{
				label: 'Media',
				icon: 'image',
				url: '/dashboard/inhoud/media/',
			},
			{
				label: 'Enquêtes',
				icon: 'list',
				url: '/dashboard/inhoud/enquetes/',
			},
			{
				label: 'Archiveren',
				icon: 'archive',
				disabled: true,
			},
			{
				label: 'Verwijderen',
				icon: 'trash',
				isDanger: true,
			},
		],
	},
};

export const Colors: Story = {
	args: {
		open: true,
		layout: 'tiles',
		value: 'Rood',
		items: [
			{
				label: 'Zwart',
				color: '#1f1620',
			},
			{
				label: 'Grijs',
				color: '#8a8490',
			},
			{
				label: 'Wit',
				color: '#ffffff',
			},
			{
				label: 'Rood',
				color: '#b8372e',
			},
			{
				label: 'Geel',
				color: '#f2c14e',
			},
			{
				label: 'Blauw',
				color: '#2f5da8',
			},
		],
	},
};
