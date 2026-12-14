// Storybook stories for ConventionPractical: a convention's "Praktisch" as Cons reads it, where the con is (its place in
// bold, then its address) (from the tablet up) with "Aanpassen", and four parts in two columns, each with its icon, three
// of them with the tag "Staff ziet dit" (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { STAFF_TAG } from '@/lib/cons/staffTag';

import ConventionPractical from './ConventionPractical';

const meta: Meta<typeof ConventionPractical> = {
	title: 'Dashboard/Cons/ConventionPractical',
	component: ConventionPractical,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'A convention\'s "Praktisch" as it is read: a line on top that says where the con is or where Praktisch comes from, with one button at its end, and the parts in two columns, each with its icon, its title, a tag at the end of the title and its lines. On a phone the parts are one list under small grey capitals, without their tags, and Cons leaves the words of the line on top out there, keeping its button. The page passes the tag, so the staff reads the parts without it.',
			},
		},
	},
	args: {
		icon: 'map-pin',
		title: 'Jaarbeurs Utrecht',
		text: 'Jaarbeursplein 6, Utrecht',
		action: {
			value: 'Aanpassen',
			icon: 'edit',
			onClick: fn(),
		},
		isSourceHiddenOnPhone: true,
		items: [
			{
				id: 1,
				title: 'Staff en polsbandjes',
				icon: 'door',
				tag: STAFF_TAG,
				facts: [
					{
						label: 'Ingang',
						value: 'Hal 7, ingang voor standhouders aan de noordkant',
					},
					{
						label: 'Polsbandjes',
						value: '6 voor de stand; ophalen bij de infostand tijdens de opbouw',
					},
				],
			},
			{
				id: 2,
				title: 'Parkeren en ov',
				icon: 'car',
				tag: STAFF_TAG,
				facts: [
					{
						label: 'Auto',
						value: 'P1; op beursdagen een parkeerkaart nodig',
					},
					{
						label: 'Trein',
						value: 'Utrecht Centraal, 5 minuten lopen',
					},
				],
			},
			{
				id: 3,
				title: 'Opbouw en afbouw',
				icon: 'clock',
				tag: STAFF_TAG,
				facts: [
					{
						label: 'Opbouw',
						value: 'Vrijdag 08:00 – 20:00',
					},
					{
						label: 'Afbouw',
						value: 'Zondag na 18:00, tot 23:00',
					},
				],
			},
			{
				id: 4,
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
};

export default meta;

type Story = StoryObj<typeof ConventionPractical>;

export const Default: Story = {};
