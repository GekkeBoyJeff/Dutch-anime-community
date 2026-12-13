// Storybook stories for ConventionDialog: "Nieuwe conventie", empty and plum (Default), and "Conventie aanpassen" for a
// convention that exists, with its colour, the choice of who at DAC keeps the contact and "Conventie verwijderen" (Edit).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import ConventionDialog from './ConventionDialog';

const meta: Meta<typeof ConventionDialog> = {
	title: 'Dashboard/Cons/ConventionDialog',
	component: ConventionDialog,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: '"Nieuwe conventie" on Cons and "Conventie aanpassen" on a convention: its name, short name, its colour (a row of its short name in each colour it can have), what DAC does there (a stand, events or both, as a list of checkboxes), place, how often it comes back and its site; when it is changed also who at DAC keeps the contact, chosen from who may change Cons, and "Conventie verwijderen", which opens the dialog that removes it.',
			},
			story: {
				inline: false,
				height: '58rem',
			},
		},
	},
	args: {
		isPending: false,
		onClose: fn(),
		onConfirm: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof ConventionDialog>;

export const Default: Story = {};

export const Edit: Story = {
	args: {
		convention: {
			name: 'Dutch Comic Con',
			shortName: 'DCC',
			colour: 'plum',
			activities: ['stand', 'events'],
			place: 'Jaarbeurs Utrecht',
			editionsPerYear: 2,
			website: 'dutchcomiccon.com',
			contactMemberId: 1,
		},
		editors: [
			{
				memberId: 1,
				name: 'Name Surname',
			},
			{
				memberId: 2,
				name: 'Other Name',
			},
		],
		onDelete: fn(),
	},
};
