// Storybook stories for ConventionContactDialog: "Contact toevoegen", empty (Default), and "Contact aanpassen" for
// someone at the con who is saved, filled in (Edit).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import ConventionContactDialog from './ConventionContactDialog';

const meta: Meta<typeof ConventionContactDialog> = {
	title: 'Dashboard/Cons/ConventionContactDialog',
	component: ConventionContactDialog,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: '"Contact toevoegen" and "Contact aanpassen" under a convention\'s "Contacten": the name of someone at the con, their role there out of a list (Standhouders, Programma en panels, Pers, Facturen), their organisation, e-mail, phone and a note, one field under the other. A name and a role are needed.',
			},
			story: {
				inline: false,
				height: '44rem',
			},
		},
	},
	args: {
		conventionName: 'Dutch Comic Con',
		isPending: false,
		onClose: fn(),
		onConfirm: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof ConventionContactDialog>;

export const Default: Story = {};

export const Edit: Story = {
	args: {
		contact: {
			name: 'Name Surname',
			role: 'Programma en panels',
			organisation: 'Dutch Comic Con',
			email: 'programma@example.com',
			phone: '06 12 34 56 78',
			note: 'Belt liever dan dat ze mailt',
		},
	},
};
