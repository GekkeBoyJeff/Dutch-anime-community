// Storybook stories for Menu: a ⋯ menu of actions and links, one with a setting that is on, a choice, and a choice of
// colours.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import Menu from './Menu';

const meta: Meta<typeof Menu> = {
	title: 'Components/Menu',
	component: Menu,
	parameters: {
		docs: {
			description: {
				component:
					'The ⋯ menu with the actions on a row, the last one red when it removes something, each with the key that does the same on the right when there is one. An item with `checked` is a setting with a switch, here with a `description` under it. With a `value` it is a choice, the picked item with a tick. With `isAtPointer` it opens from its top-left corner, like the menu of a right-click. Items with a `color` are round swatches in a grid, for a choice of colours.',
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

export const WithSetting: Story = {
	args: {
		open: true,
		items: [
			{
				label: 'Downloaden',
				icon: 'download',
				onClick: fn(),
			},
			{
				label: 'Staff ziet dit',
				icon: 'eye',
				description: 'Bij Praktisch van Zomer 2027',
				checked: true,
				onClick: fn(),
			},
			{
				label: 'Verwijderen',
				icon: 'trash',
				isDanger: true,
				onClick: fn(),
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

export const Colors: Story = {
	args: {
		open: true,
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
