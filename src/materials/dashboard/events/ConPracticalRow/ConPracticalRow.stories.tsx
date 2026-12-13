// Storybook stories for ConPracticalRow: "Goed om te weten", the row at the foot of a shift card that opens the con's
// "Praktisch" (Default). It sits in a card on Start; the stories of NextShiftCard and ConDay show it there.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import ConPracticalRow from './ConPracticalRow';

const meta: Meta<typeof ConPracticalRow> = {
	title: 'Dashboard/Events/ConPracticalRow',
	component: ConPracticalRow,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: '"Goed om te weten" at the foot of a shift card: the row, across the card\'s whole width under a line, that opens "Praktisch" of the con (the way in, the wristbands, parking and the con\'s rules).',
			},
		},
	},
	args: {
		eventId: 3,
	},
};

export default meta;

type Story = StoryObj<typeof ConPracticalRow>;

export const Default: Story = {};
