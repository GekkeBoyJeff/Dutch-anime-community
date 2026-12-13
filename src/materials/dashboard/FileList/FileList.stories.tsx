// Storybook stories for FileList: three documents of a con, each with its size, who uploaded it and when, two marked for
// the staff, with a button that saves it and a ⋯ menu (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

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
				component: 'Files as rows: each with a file icon on a tile, its name as the button that opens it, a line under it (its size, who added it and when), a tag, a button that saves it and a ⋯ menu, such as the documents of a convention or the files that came with a mail.',
			},
		},
	},
	args: {
		items: [
			{
				key: '1',
				name: 'Handleiding standhouders 2027.pdf',
				sub: '2,4 MB · Name · 4 dec',
				tag: {
					value: 'Staff ziet dit',
					tone: 'good',
					icon: 'eye',
				},
				onOpen: fn(),
				onDownload: fn(),
				actions: ACTIONS,
			},
			{
				key: '2',
				name: 'Plattegrond hal 7.pdf',
				sub: '880 kB · Name · 4 dec',
				tag: {
					value: 'Staff ziet dit',
					tone: 'good',
					icon: 'eye',
				},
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
