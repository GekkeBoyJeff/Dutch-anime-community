// Storybook stories for ConventionPractical: a convention's "Informatie" as Cons reads it, with "Informatie aanpassen",
// "Waar" first and then three parts, one with a line without a label (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import ConventionPractical from './ConventionPractical';

const meta: Meta<typeof ConventionPractical> = {
	title: 'Dashboard/Cons/ConventionPractical',
	component: ConventionPractical,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'A convention\'s "Informatie" as it is read: a line on top that says who reads it and who changed it last, with its buttons at its end, then a row per part: "Waar" first, with the place in bold, its address and "Route", then each part with its icon, its name and its lines two by two. On a phone the buttons stand under the line and each name over its lines.',
			},
		},
	},
	args: {
		text: 'De staff van elke editie leest dit · bijgewerkt door Fleur op 4 dec',
		actions: [
			{
				value: 'Informatie aanpassen',
				icon: 'edit',
				iconPosition: 'start',
				onClick: fn(),
			},
		],
		place: {
			name: 'Jaarbeurs Utrecht',
			address: 'Jaarbeursplein 6, Utrecht',
		},
		items: [
			{
				key: '1',
				title: 'Staff en polsbandjes',
				icon: 'door',
				facts: [
					{
						label: 'Ingang',
						value: 'Hal 7, ingang voor standhouders aan de noordkant',
					},
					{
						label: 'Polsbandjes',
						value: '6 voor de stand; ophalen bij de infostand tijdens de opbouw',
					},
					{
						label: 'Namen doorgeven',
						value: 'Voor 1 juni, via het portaal',
					},
				],
			},
			{
				key: '2',
				title: 'Parkeren en ov',
				icon: 'car',
				facts: [
					{
						label: 'Auto',
						value: 'P1 Jaarbeurs; op beursdagen een parkeerkaart nodig',
					},
					{
						label: 'Trein',
						value: 'Utrecht Centraal, 5 minuten lopen',
					},
				],
			},
			{
				key: '3',
				title: 'Regels van de con',
				icon: 'warning',
				facts: [
					{
						label: '',
						value: 'Iedereen van de stand is er minstens 8 uur per dag',
					},
					{
						label: 'Sponsors',
						value: 'Geen merken of sponsors op de stand zonder toestemming',
					},
					{
						label: 'Foto’s',
						value: 'Van bezoekers alleen met hun toestemming',
					},
				],
			},
		],
	},
};

export default meta;

type Story = StoryObj<typeof ConventionPractical>;

export const Default: Story = {};
