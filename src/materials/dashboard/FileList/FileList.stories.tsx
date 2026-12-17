// Storybook stories for FileList: three documents of a con as rows, each with its size, who uploaded it and when, two
// marked for the staff, with a button that saves it and a ⋯ menu (Default), and the files of a mail as tiles, one of
// them on its way from the mailbox (Tiles).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { STAFF_TAG } from '@/lib/cons/staffTag';
import type { MenuItem } from '@/materials/components/Menu/Menu';

import FileList from './FileList';

// The ⋯ menu of a document.
const ACTIONS: MenuItem[] = [
	{
		label: 'Naam wijzigen',
		icon: 'edit',
		onClick: fn(),
	},
	{
		label: 'Verwijderen',
		icon: 'trash',
		isDanger: true,
		onClick: fn(),
	},
];

const meta: Meta<typeof FileList> = {
	title: 'Dashboard/FileList',
	component: FileList,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'Files as rows or tiles: each with a file icon, its name as the button that opens it, a line under it (its size, who added it and when), a tag, a button that saves it, a cross that takes it out and a ⋯ menu. Rows stand one under the other, as the documents of a convention; tiles stand side by side, the whole tile the button, as the files of a mail. While a file is on its way after a click, a spinner takes the place of its icon and "Wordt opgehaald…" the place of its line.',
			},
		},
	},
	args: {
		items: [
			{
				key: '1',
				name: 'Handleiding standhouders 2027.pdf',
				sub: '2,4 MB · Name · 4 dec',
				tag: STAFF_TAG,
				onOpen: fn(),
				onDownload: fn(),
				actions: ACTIONS,
			},
			{
				key: '2',
				name: 'Plattegrond hal 7.pdf',
				sub: '880 kB · Name · 4 dec',
				tag: STAFF_TAG,
				onOpen: fn(),
				onDownload: fn(),
				actions: ACTIONS,
			},
			{
				key: '3',
				name: 'Contract stand F12.pdf',
				sub: '210 kB · Other · 2 dec',
				onOpen: fn(),
				onDownload: fn(),
				actions: ACTIONS,
			},
		],
	},
};

export default meta;

type Story = StoryObj<typeof FileList>;

export const Default: Story = {};

export const Tiles: Story = {
	args: {
		variant: 'tiles',
		items: [
			{
				key: '1',
				name: 'factuur-F12-2027.pdf',
				sub: '96 kB · Openen',
				isPending: true,
				onOpen: fn(),
			},
			{
				key: '2',
				name: 'plattegrond-hal-7.pdf',
				sub: '1,2 MB · Openen',
				onOpen: fn(),
			},
		],
	},
};
