// Storybook stories for ConventionPracticalEditor: "Informatie" of a convention while it is changed, with its address
// and two parts as rows (Default), the same on a phone (Phone), "Opslaan" with a part that has no name (WithoutTitle),
// and the form of one edition, with a part of the convention as it is, one hidden, one changed and one of its own
// (Edition).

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
				component: 'The form of a convention\'s "Informatie": a bar that says the change holds for every edition and the staff reads it, with "Annuleren" and "Opslaan" on a computer, the row "Waar" with the address, and each part as a row: its icon, a field for its name and a ⋯ menu (its icon, up, down, "Onderdeel weghalen") on the left, and its lines on the right, each a label that may stay empty, what it says and a cross. An emptied line is not saved. A part without a name turns red only once "Opslaan" is pressed.',
			},
		},
	},
	args: {
		conventionName: 'Dutch Comic Con',
		place: 'Jaarbeurs Utrecht',
		value: {
			address: 'Jaarbeursplein 6, Utrecht',
			parts: [
				{
					key: '1',
					id: 1,
					title: 'Staff en polsbandjes',
					icon: 'door',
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

// On a phone: the name of each part over its lines, and each line a label, what it says and a cross.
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

// The form of one edition: no row "Waar", "Annuleren" and "Opslaan" in the bar at every width, and per part of the
// convention "Tonen": "Staff en polsbandjes" as the convention has it, "Afspraken" hidden, "Parkeren en ov" changed for
// the edition; then "Cosplaywedstrijd", the edition's own.
export const Edition: Story = {
	args: {
		place: undefined,
		editionName: 'Dutch Comic Con Zomer 2027',
		value: {
			address: '',
			parts: [
				{
					key: 'convention-1',
					title: 'Staff en polsbandjes',
					icon: 'door',
					facts: [
						{
							label: 'Ingang',
							value: 'Hal 7, ingang voor standhouders aan de noordkant',
						},
					],
					conventionPart: {
						id: 1,
						key: '1',
						title: 'Staff en polsbandjes',
						icon: 'door',
						facts: [
							{
								label: 'Ingang',
								value: 'Hal 7, ingang voor standhouders aan de noordkant',
							},
						],
						updatedAt: '2026-12-04T10:00:00Z',
					},
					isHidden: false,
					isChanged: false,
				},
				{
					key: 'convention-2',
					title: 'Afspraken',
					icon: 'gem',
					facts: [
						{
							label: 'Stand',
							value: 'Halve prijs, in ruil voor twee panels op zaterdag',
						},
					],
					conventionPart: {
						id: 2,
						key: '2',
						title: 'Afspraken',
						icon: 'gem',
						facts: [
							{
								label: 'Stand',
								value: 'Halve prijs, in ruil voor twee panels op zaterdag',
							},
						],
						updatedAt: '2026-12-04T10:00:00Z',
					},
					isHidden: true,
					isChanged: false,
				},
				{
					key: 'convention-3',
					title: 'Parkeren en ov',
					icon: 'car',
					facts: [
						{
							label: 'Auto',
							value: 'Dit jaar P3; P1 is dicht',
						},
					],
					conventionPart: {
						id: 3,
						key: '3',
						title: 'Parkeren en ov',
						icon: 'car',
						facts: [
							{
								label: 'Auto',
								value: 'P1 Jaarbeurs; parkeerkaart nodig',
							},
						],
						updatedAt: '2026-12-04T10:00:00Z',
					},
					isHidden: false,
					isChanged: true,
				},
				{
					key: 'edition-1',
					title: 'Cosplaywedstrijd',
					icon: 'info',
					facts: [
						{
							label: '',
							value: 'Zaterdag om 14:00 op het hoofdpodium',
						},
					],
				},
			],
		},
	},
};
