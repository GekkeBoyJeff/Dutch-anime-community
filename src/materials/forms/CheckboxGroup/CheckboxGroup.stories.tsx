import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import CheckboxGroup from './CheckboxGroup';

const meta: Meta<typeof CheckboxGroup> = {
	title: 'Forms/CheckboxGroup',
	component: CheckboxGroup,
	parameters: {
		docs: {
			description: {
				component:
					'A set of checkboxes that share one list of ticked values, as boxes or as rows. Name the group with ariaLabel.',
			},
		},
	},
	args: {
		ariaLabel: 'Pushmeldingen',
		defaultValue: ['events'],
		options: [
			{
				value: 'events',
				label: 'Nieuwe evenementen',
			},
			{
				value: 'surveys',
				label: 'Enquêtes',
			},
			{
				value: 'news',
				label: 'Nieuws van DAC',
			},
		],
	},
};

export default meta;

type Story = StoryObj<typeof CheckboxGroup>;

export const Default: Story = {};

// Rows to act on at once, such as declarations to pay out. One cannot be selected and says why.
export const Rows: Story = {
	args: {
		ariaLabel: 'Declaraties',
		variant: 'row',
		defaultValue: ['claim-1'],
		options: [
			{
				value: 'claim-1',
				label: 'Name Surname',
				description: 'Treinkaartje',
				detail: '€ 18,40',
			},
			{
				value: 'claim-2',
				label: 'Name Surname',
				description: 'Printwerk voor de stand',
				detail: '€ 42,00',
			},
			{
				value: 'claim-3',
				label: 'Name Surname',
				description: 'Je eigen declaratie. Iemand anders betaalt hem uit.',
				detail: '€ 14,95',
				disabled: true,
			},
		],
	},
};
