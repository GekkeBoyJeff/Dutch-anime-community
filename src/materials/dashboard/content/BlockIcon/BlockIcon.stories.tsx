// Storybook stories for BlockIcon: the icon of the block "Tekst met beeld" on a square in the colour of its group
// "Tekst" (Default), and the gear of the page itself on a light grey square, as the editor shows what is no block
// (PageItself).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { mediaTextEditor } from '@/materials/contentBlocks/MediaText/MediaText.editor';

import BlockIcon from './BlockIcon';

const meta: Meta<typeof BlockIcon> = {
	title: 'Dashboard/Content/BlockIcon',
	component: BlockIcon,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'The icon of a kind of block on a square in the colour of its group in "Blok toevoegen", or an icon on a light grey square for what is no block (the page itself, its versions, its changes), so the same kind of thing looks the same in the list of blocks, above its fields and in "Blok toevoegen".',
			},
		},
	},
	args: {
		definition: mediaTextEditor,
	},
};

export default meta;

type Story = StoryObj<typeof BlockIcon>;

export const Default: Story = {};

export const PageItself: Story = {
	args: {
		definition: undefined,
		icon: 'settings',
	},
};
