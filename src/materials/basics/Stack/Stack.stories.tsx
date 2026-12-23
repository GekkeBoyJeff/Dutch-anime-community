// Storybook stories for Stack: three cards one under the other, with the gap of the grid between them (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Card from '@/materials/components/Card/Card';

import Stack from './Stack';

const meta: Meta<typeof Stack> = {
	title: 'Basics/Stack',
	component: Stack,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'A column of components, one under the other, with the gap of the grid between them.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof Stack>;

// Stack only holds other components, which are JSX, so this one story puts three cards in with a render.
export const Default: Story = {
	render: (args) => (
		<Stack {...args}>
			<Card title="Je status">
				<p className="body is-small">Alles in orde.</p>
			</Card>
			<Card title="Je kaart">
				<p className="body is-small">Je kaart is klaar om te delen.</p>
			</Card>
			<Card title="Komend">
				<p className="body is-small">Geen evenementen deze week.</p>
			</Card>
		</Stack>
	),
};
