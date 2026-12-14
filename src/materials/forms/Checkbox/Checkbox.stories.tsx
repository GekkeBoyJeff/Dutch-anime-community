import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Checkbox from './Checkbox';

const meta: Meta<typeof Checkbox> = {
	title: 'Forms/Checkbox',
	component: Checkbox,
	parameters: {
		docs: {
			description: {
				component:
					'A single tick-box: empty, ticked or locked. As a row it selects one item of a list; as a card it is one of a few choices to tick.',
			},
		},
	},
	args: {
		label: 'Ik ga akkoord met de huisregels',
	},
};

export default meta;

type Story = StoryObj<typeof Checkbox>;

export const Default: Story = {};

export const Row: Story = {
	args: {
		variant: 'row',
		label: 'Name Surname',
		description: 'Treinkaartje',
		detail: '€ 18,40',
		checked: true,
	},
};

export const Card: Story = {
	args: {
		variant: 'card',
		label: 'Pictionary',
		checked: true,
	},
};
