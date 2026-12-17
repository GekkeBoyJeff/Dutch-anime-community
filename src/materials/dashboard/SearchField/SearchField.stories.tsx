// Storybook stories for SearchField: typing "jaarbeurs" finds an organisation with its addresses and three mails, with
// the line that leaves every match in the list (Default); an organisation chosen, as a chip in the field (Chosen); and
// typing a word that is nowhere, which says where it looked (NothingFound). What the field finds opens once something
// is typed, which the play functions do.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import SearchField from './SearchField';

const meta: Meta<typeof SearchField> = {
	title: 'Dashboard/SearchField',
	component: SearchField,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'A search over a page that finds as you type: the field, with a chosen thing that narrows the search as a chip in it, and under it what it found in sections, the typed word marked, each to choose; at the foot the line that leaves every match in the page\'s list, or what it looked through when it found nothing. The page header shows it when the page gives its search results.',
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
							icon: 'users',
							title: 'Jaarbeurs Voorbeeld',
							text: '3 adressen · 6 mails',
							detail: 'Organisatie',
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
				value: 'Alle 6 mails met \'jaarbeurs\'',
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
			icon: 'users',
			onRemove: fn(),
		},
	},
};

export const NothingFound: Story = {
	args: {
		value: 'comiket',
		results: {
			sections: [],
			emptyText: 'Mail zoekt in namen, mailadressen, organisaties, onderwerpen en de tekst, in alle mailboxen die je hebt, ook in Archief.',
		},
	},
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(canvas.getByRole('combobox'));
	},
};
