// Storybook stories for ConventionPracticalEditor: "Praktisch" of a convention while it is changed, with its address and
// two parts, one of them read by the staff (Default), the same on a phone (Phone), and "Opslaan" with a part that has no
// title (WithoutTitle).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn } from 'storybook/test';

import ConventionPracticalEditor from './ConventionPracticalEditor';

const meta: Meta<typeof ConventionPracticalEditor> = {
	title: 'Dashboard/Cons/ConventionPracticalEditor',
	component: ConventionPracticalEditor,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'The form of a convention\'s "Praktisch": a bar that says the change holds for every edition, with "Annuleren" and "Opslaan" on a computer, the address, and each part as it reads: its icon and its title with "Staff ziet dit" and a ⋯ menu (its icon, up, down, "Onderdeel weghalen") beside them, and its lines, each a label with what it says in a field. An emptied line is not saved. A part without a title turns red only once "Opslaan" is pressed.',
			},
		},
	},
	args: {
		conventionName: 'Dutch Comic Con',
		value: {
			address: 'Jaarbeursplein 6, Utrecht',
			parts: [
				{
					key: '1',
					id: 1,
					title: 'Staff en polsbandjes',
					icon: 'door',
					isForStaff: true,
					facts: [
						{
							label: 'Ingang',
							value: 'Hal 7, ingang voor standhouders aan de noordkant',
						},
						{
							label: 'Polsbandjes',
							value: '6, ophalen bij de infostand',
						},
					],
				},
				{
					key: '2',
					id: 2,
					title: 'Afspraken',
					icon: 'gem',
					isForStaff: false,
					facts: [
						{
							label: 'Stand',
							value: 'Halve prijs, in ruil voor twee panels op zaterdag',
						},
					],
				},
			],
		},
		isPending: false,
		onValueChange: fn(),
		onCancel: fn(),
		onSave: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof ConventionPracticalEditor>;

export const Default: Story = {};

// A part on a phone: "Staff ziet dit" on a row of its own, and each line a box with its label over the text.
export const Phone: Story = {
	globals: {
		viewport: {
			value: 'phone',
		},
	},
};

// "Opslaan" with a part without a title: the form goes to it and says what to do, and nothing is saved. On a computer,
// where that button stands in the form.
export const WithoutTitle: Story = {
	globals: {
		viewport: {
			value: 'desktop',
		},
	},
	args: {
		value: {
			address: '',
			parts: [
				{
					key: 'new',
					title: '',
					icon: 'info',
					isForStaff: false,
					facts: [
						{
							label: '',
							value: '',
						},
					],
				},
			],
		},
	},
	play: async ({ args, canvas, userEvent }) => {
		await userEvent.click(canvas.getByRole('button', { name: 'Opslaan' }));
		await expect(canvas.getByText('Geef dit onderdeel een naam, of haal het weg met ⋯.')).toBeVisible();
		await expect(args.onSave).not.toHaveBeenCalled();
	},
};
