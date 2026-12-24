import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import ConventionPractical from './ConventionPractical';

const meta: Meta<typeof ConventionPractical> = {
	title: 'Dashboard/Cons/ConventionPractical',
	component: ConventionPractical,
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
