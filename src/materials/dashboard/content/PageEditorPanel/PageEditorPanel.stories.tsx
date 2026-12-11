// Storybook stories for PageEditorPanel: the panel of the page itself, behind the gear, with two groups of fields
// (Default), and the panel of a block, with the colour of its group and its ⋯ menu (Block).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { mediaTextEditor } from '@/materials/contentBlocks/MediaText/MediaText.editor';
import { BLOCK_MENU_ITEMS } from '@/materials/dashboard/content/BlockList/BlockList.stories';
import BlockTypedField from '@/materials/dashboard/content/BlockTypedField/BlockTypedField';
import PageEditorPanelGroup from '@/materials/dashboard/content/PageEditorPanelGroup/PageEditorPanelGroup';
import Switch from '@/materials/forms/Switch/Switch';

import PageEditorPanel from './PageEditorPanel';

const meta: Meta<typeof PageEditorPanel> = {
	title: 'Dashboard/Content/PageEditorPanel',
	component: PageEditorPanel,
	parameters: {
		layout: 'padded',
		column: 4,
		docs: {
			description: {
				component: 'One panel on the right of the page editor: a head with the tile, the name and a line about what it shows, with its ⋯ menu, and under it what the panel holds, mostly fields in groups (PageEditorPanelGroup).',
			},
		},
	},
	args: {
		tile: { icon: 'settings' },
		title: 'Pagina',
		text: 'Titel, adres, menu en hoe hij gedeeld wordt',
	},
	// The fields are JSX children, so the render puts two groups of them inside; everything else comes from args.
	render: (args) => (
		<PageEditorPanel {...args}>
			<PageEditorPanelGroup title="Pagina">
				<BlockTypedField
					label="Titel"
					max={60}
					value="Over DAC"
					disabled={false}
					onChange={fn()}
				/>
			</PageEditorPanelGroup>
			<PageEditorPanelGroup
				title="Zichtbaar"
				text="Uit: de pagina is weg en het adres geeft een nette melding."
			>
				<Switch
					size="compact"
					label="Op de site"
					checked
					onCheckedChange={fn()}
				/>
			</PageEditorPanelGroup>
		</PageEditorPanel>
	),
};

export default meta;

type Story = StoryObj<typeof PageEditorPanel>;

export const Default: Story = {};

export const Block: Story = {
	args: {
		tile: { definition: mediaTextEditor },
		title: mediaTextEditor.label,
		text: 'Anime is leuker met z’n allen.',
		ariaLabel: `Velden van ${mediaTextEditor.label}`,
		menuItems: BLOCK_MENU_ITEMS,
	},
};
