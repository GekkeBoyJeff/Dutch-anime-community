import ConventionMore from './ConventionMore';

const meta = {
	title: 'Dashboard/Cons/ConventionMore',
	component: ConventionMore,
	parameters: {
		dashboardPanel: true,
	},
	globals: {
		viewport: {
			value: 'phone',
		},
	},
};

export default meta;

export const Default = {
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
