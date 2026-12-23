// Storybook stories for FileTiles: the files of a mail, one of them on its way from the mailbox (Default), and files
// chosen for a mail, which a cross takes out (Chosen).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import FileTiles from './FileTiles';

const meta: Meta<typeof FileTiles> = {
	title: 'Dashboard/FileTiles',
	component: FileTiles,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'Files as small tiles side by side, such as the files of a mail. The whole tile opens the file; while it is on its way a spinner takes the place of its icon, and a cross takes out a file that was chosen.',
			},
		},
	},
	args: {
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

export default meta;

type Story = StoryObj<typeof FileTiles>;

export const Default: Story = {};

export const Chosen: Story = {
	args: {
		items: [
			{
				key: '1',
				name: 'plattegrond-hal-7.pdf',
				sub: '1,2 MB',
				onOpen: fn(),
				onRemove: fn(),
			},
		],
	},
};
