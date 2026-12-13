// Storybook stories for ConventionPracticalEditor: "Praktisch" of a convention while it is changed, with its address and
// two parts, one of them read by the staff (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import ConventionPracticalEditor from './ConventionPracticalEditor';

const meta: Meta<typeof ConventionPracticalEditor> = {
	title: 'Dashboard/Cons/ConventionPracticalEditor',
	component: ConventionPracticalEditor,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'The form of a convention\'s "Praktisch": a bar that says the change holds for every edition, with "Annuleren" and "Opslaan", the address, and each part with its icon, its title, "Staff ziet dit" and its lines. "Opslaan" waits until every part has a title.',
			},
		},
	},
	args: {
		conventionName: 'Dutch Comic Con',
		value: {
			address: 'Jaarbeursplein 6, Utrecht',
			parts: [
				{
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
