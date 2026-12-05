import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import FactList from './FactList';

const meta: Meta<typeof FactList> = {
	title: 'Components/FactList',
	component: FactList,
	parameters: {
		docs: {
			description: {
				component: 'Short facts, each a label with what it says: the programme of an event, what is good to know before you go, or who Amelia is.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof FactList>;

export const Default: Story = {
	args: {
		items: [
			{
				label: 'Mee',
				value: 'Je eigen spel, als je wilt. Drinken is er.',
			},
			{
				label: 'Leeftijd',
				value: 'Iedereen, onder de 16 met toestemming van je ouders.',
			},
			{
				label: 'Toegang',
				value: 'Begane grond, met een rustige hoek om even bij te komen.',
			},
		],
	},
};

export const StrongValue: Story = {
	args: {
		...Default.args,
		variant: 'strong-value',
	},
};
