import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Tabs from './Tabs';

const meta: Meta<typeof Tabs> = {
	title: 'Components/Tabs',
	component: Tabs,
};

export default meta;

type Story = StoryObj<typeof Tabs>;

export const Default: Story = {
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
