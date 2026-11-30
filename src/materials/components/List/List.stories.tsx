import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import List from './List';

const meta: Meta<typeof List> = {
	title: 'Components/List',
	component: List,
	parameters: {
		docs: {
			description: {
				component: 'A list of list items, such as what happens on Discord every week. The hover and the focus come from the list item; `hasColumns` puts three side by side from the desktop up.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof List>;

export const Default: Story = {
	args: {
		items: [
			{
				title: 'Gamenight',
				sub: 'Elke woensdag · 20:30 · Discord',
				icon: 'gamepad',
				trailingIcon: 'arrow-right',
				url: '/agenda/',
			},
			{
				title: 'Watchparty',
				sub: 'Elke vrijdag · 20:00 · #cinema',
				icon: 'tv',
				trailingIcon: 'arrow-right',
				url: '/agenda/',
			},
			{
				title: 'Tekenuurtje',
				sub: 'Elke zondag · 15:00 · Discord',
				icon: 'brush',
				trailingIcon: 'arrow-right',
				url: '/agenda/',
			},
		],
	},
};

export const InColumns: Story = {
	args: {
		...Default.args,
		hasColumns: true,
	},
};
