import { fn } from 'storybook/test';

import AddressField from './AddressField';

const meta = {
	title: 'Dashboard/Messages/AddressField',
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
};

export default meta;

export const Default = {
	play: async ({ canvas, userEvent }) => {
		await userEvent.type(canvas.getByRole('combobox'), 'voorbeeld');
	},
};
