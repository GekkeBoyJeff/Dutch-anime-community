// Storybook story for ConventionMore: "Meer" of a convention on a phone with its three parts (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import ConventionMore from './ConventionMore';

const meta: Meta<typeof ConventionMore> = {
	title: 'Dashboard/Cons/ConventionMore',
	component: ConventionMore,
	parameters: {
		dashboardPanel: true,
		docs: {
			description: {
				component: '"Meer" on a convention\'s page on a phone: the parts its row of tabs has no room for, each with how many it holds.',
			},
		},
	},
	globals: {
		viewport: {
			value: 'phone',
		},
	},
};

export default meta;

type Story = StoryObj<typeof ConventionMore>;

export const Default: Story = {
	args: {
		items: [
			{
				label: 'Documenten',
				url: '/dashboard/cons/conventie/?id=1&deel=documenten',
				count: 14,
				icon: 'folder',
				sub: 'Per editie; de plattegrond en de handleiding',
			},
			{
				label: 'Edities',
				url: '/dashboard/cons/conventie/?id=1&deel=edities',
				count: 9,
				icon: 'layers',
				sub: 'Elke editie met stand, staff en kosten',
			},
			{
				label: 'Mail',
				url: '/dashboard/cons/conventie/?id=1&deel=mail',
				count: 5,
				icon: 'mail',
				sub: 'Van de adressen van de con',
			},
		],
	},
};
