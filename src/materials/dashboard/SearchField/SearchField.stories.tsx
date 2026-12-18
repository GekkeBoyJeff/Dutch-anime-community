// Storybook stories for SearchField: typing "jaarbeurs" finds an organisation with its addresses and two mails, with
// the line that puts every match in the list (Default); an organisation chosen, as a chip in the field (Chosen); and a
// field without results, which only filters the page as you type (FilterOnly). What the field finds opens once
// something is typed, which the play function does; on a phone the search then takes the whole screen.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import SearchField from './SearchField';

const meta: Meta<typeof SearchField> = {
	title: 'Dashboard/SearchField',
	component: SearchField,
	parameters: {
		// Known: a hidden element in it can take the focus (aria-hidden-focus).
		a11y: { test: 'todo' },
		layout: 'padded',
		docs: {
			description: {
				component: 'A search over a page: the field, with a chosen thing that narrows the search as a chip in it, the key "/" that puts the cursor in it and a cross that empties it. With results it finds as you type: under it what it found in sections, the typed word marked, each with its icon in a tile, and at the foot the line that puts every match in the page\'s list. On a phone that search takes the whole screen while it is used, with "Annuleren" beside the field. The page header shows it as the search over the page.',
			},
		},
	},
	args: {
		value: '',
		placeholder: 'Zoek in mail, namen en organisaties',
		ariaLabel: 'Zoek in de mail op naam, mailadres, organisatie, onderwerp of tekst',
		onValueChange: fn(),
		results: {
			sections: [
				{
					heading: 'Organisaties en adressen',
					items: [
						{
							key: 'organisation-1',
							icon: 'building',
							title: 'Jaarbeurs Voorbeeld',
							text: '3 adressen · 6 mails',
							kind: 'Organisatie',
							onClick: fn(),
						},
						{
							key: 'address-1',
							icon: 'at-sign',
							title: 'events@jaarbeurs.example.com',
							text: 'Name Surname',
							onClick: fn(),
						},
					],
				},
				{
					heading: 'Mails',
					items: [
						{
							key: 'mail-1',
							icon: 'mail',
							title: 'Standhuur F12',
							text: 'Name Surname · Meld je bij de ingang van de hal in de Jaarbeurs',
							detail: '11:02',
							onClick: fn(),
						},
						{
							key: 'mail-2',
							icon: 'mail',
							title: 'Factuur stand F12',
							text: 'facturen@jaarbeurs.example.com · In de bijlage de factuur',
							detail: '2 dec',
							onClick: fn(),
						},
					],
				},
			],
			emptyText: 'Mail zoekt in namen, mailadressen, organisaties, onderwerpen en de tekst, in alle mailboxen die je hebt, ook in Archief.',
			action: {
				value: 'Alle 6 mails met ‘jaarbeurs’',
				onClick: fn(),
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof SearchField>;

export const Default: Story = {
	args: {
		value: 'jaarbeurs',
	},
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(canvas.getByRole('combobox'));
	},
};

export const Chosen: Story = {
	args: {
		chip: {
			value: 'Jaarbeurs Voorbeeld',
			icon: 'building',
			onRemove: fn(),
		},
	},
};

export const FilterOnly: Story = {
	args: {
		placeholder: 'Zoek in formulieren, namen en mailadressen',
		ariaLabel: 'Zoek in de formulieren op naam, e-mail, formulier, onderwerp of tekst',
		results: undefined,
	},
};
