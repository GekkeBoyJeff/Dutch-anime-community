// Storybook stories for AddressField: the field Cc of a mail whose Aan holds an address of an organisation, which
// typing finds grouped under that organisation, the address in Aan grey. The suggestions open once something is typed,
// which the play function does; the chosen addresses and how many it holds at most are in the controls.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import AddressField from './AddressField';

const meta = {
	title: 'Dashboard/AddressField',
	component: AddressField,
	args: {
		value: [],
		onValueChange: fn(),
		ariaLabel: 'Cc',
		sections: [
			{
				heading: 'Voorbeeldcon Organisatie',
				icon: 'building',
				items: [
					{
						address: 'planning@example.org',
						name: 'Planning',
					},
					{
						address: 'facturen@example.org',
						name: 'Debiteuren',
					},
					{
						address: 'events@example.org',
						name: 'Name Surname',
					},
				],
			},
			{
				heading: 'Mensen die mailden',
				icon: 'at-sign',
				items: [
					{
						address: 'second@example.com',
						name: 'Second Name',
					},
				],
			},
		],
		taken: [
			{
				address: 'events@example.org',
				text: 'staat al bij Aan',
			},
		],
	},
} satisfies Meta<typeof AddressField>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
	play: async ({ canvas, userEvent }) => {
		await userEvent.type(canvas.getByRole('combobox'), 'voorbeeld');
	},
};
