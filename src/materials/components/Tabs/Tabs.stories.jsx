import Tabs from './Tabs';

const meta = {
	title: 'Components/Tabs',
	component: Tabs,
};

export default meta;

export const Default = {
	args: {
		ariaLabel: 'Onderdelen van Dutch Comic Con winter',
		value: 0,
		items: [
			{
				label: 'Overzicht',
				url: '?id=2',
			},
			{
				label: 'Programma',
				url: '?id=2&deel=programma',
			},
			{
				label: 'Rooster',
				url: '?id=2&deel=rooster',
				count: 2,
			},
			{
				label: 'Kosten',
				url: '?id=2&deel=kosten',
			},
		],
	},
};
