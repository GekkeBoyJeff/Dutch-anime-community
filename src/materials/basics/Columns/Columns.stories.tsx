import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Column from '@/materials/basics/Column/Column';

import Columns from './Columns';

const meta: Meta<typeof Columns> = {
	title: 'Basics/Columns',
	component: Columns,
	parameters: {
		grid: true,
		docs: {
			description: {
				component: 'A row of the 12-column grid. Put Column cells inside and give each a span; the row keeps the space between them.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof Columns>;

// Columns only holds Column cells, which are JSX, so this one story builds them in a render.
export const Default: Story = {
	render: (args) => (
		<Columns {...args}>
			<Column
				span={{
					default: 12,
					tablet: 4,
				}}
			>
				1 / 3
			</Column>
			<Column
				span={{
					default: 12,
					tablet: 4,
				}}
			>
				2 / 3
			</Column>
			<Column
				span={{
					default: 12,
					tablet: 4,
				}}
			>
				3 / 3
			</Column>
		</Columns>
	),
};
