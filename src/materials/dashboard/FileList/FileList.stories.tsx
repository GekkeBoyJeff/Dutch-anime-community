// Storybook stories for FileList: three documents of a con, each with its size, who uploaded it and when, two marked
// for the staff, with a button that saves it and a ⋯ menu.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import type { TagProps } from '@/materials/basics/Tag/Tag';
import type { MenuItem } from '@/materials/components/Menu/Menu';

import FileList from './FileList';

// What marks a file that more people read.
const STORY_TAG: TagProps = {
	value: 'Staff ziet dit',
	tone: 'good-text',
	icon: 'eye',
};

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
				component: 'Files as rows, such as the documents of a convention: each with a file icon, its name, a line under it, a tag, a button that saves it and a ⋯ menu. The whole row opens the file.',
			},
		},
	},
	args: {
		items: [
			{
				key: '1',
				name: 'Handleiding standhouders 2027.pdf',
				sub: '2,4 MB · Name · 4 dec',
				tag: STORY_TAG,
				onOpen: fn(),
				onDownload: fn(),
				actions: ACTIONS,
			},
			{
				key: '2',
				name: 'Plattegrond hal 7.pdf',
				sub: '880 kB · Name · 4 dec',
				tag: STORY_TAG,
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
