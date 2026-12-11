// Storybook stories for ConTaskList: what is left to arrange for a con, a request, a gap in the roster and the packing
// (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import ConTaskList from './ConTaskList';

const meta: Meta<typeof ConTaskList> = {
	title: 'Dashboard/Events/ConTaskList',
	component: ConTaskList,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'The things to arrange for a con, each a row with a tinted icon, what it is, how many it is about and a chevron to where it is arranged.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof ConTaskList>;

export const Default: Story = {
	args: {
		items: [
			{
				key: 'requests',
				title: '2 vragen om uit het rooster',
				sub: 'Zaterdag 10:00-12:00 · gisteren',
				icon: 'users',
				tone: 'purple',
				url: '/dashboard/evenementen/evenement/rooster/?id=2',
				count: 2,
			},
			{
				key: 'gap',
				title: 'Zondag 14:00-16:00',
				sub: '1 persoon te weinig',
				icon: 'warning',
				tone: 'red',
				url: '/dashboard/evenementen/evenement/rooster/?id=2',
				count: 1,
			},
			{
				key: 'packing',
				title: 'Meenemen',
				sub: '4 van 12 ingepakt',
				icon: 'list',
				tone: 'plain',
				url: '/dashboard/evenementen/evenement/meenemen/?id=2',
			},
		],
	},
};
