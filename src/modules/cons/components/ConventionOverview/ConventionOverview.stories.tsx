// Storybook stories for ConventionOverview: the "Overzicht" of a convention with its next edition and its files, what was
// agreed, who at DAC keeps the contact, three people at the con, each opening their contact, the numbers of its last
// edition and its newest mail, as someone who may change Cons sees it (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { LOADED_CONVENTION } from '@/modules/cons/consStoryData';

import ConventionOverview from './ConventionOverview';

const meta: Meta<typeof ConventionOverview> = {
	title: 'Dashboard/Cons/ConventionOverview',
	component: ConventionOverview,
	parameters: {
		layout: 'padded',
		dashboard: true,
		docs: {
			description: {
				component: 'The "Overzicht" of a convention: its next edition with the files of that edition and what was agreed last, and beside them who at DAC keeps the contact, for whoever may change Cons the people at the con, each opening their contact, with a button to mail and to call them, what the system counted of the last edition that is over, and for whoever may change Cons its newest mail, which opens in Berichten › Mail for whoever may read its mailbox. The sections stand without cards, the side ones beyond a line; on a phone only the next edition, the people at the con and the files show, in that order.',
			},
		},
	},
	args: {
		convention: LOADED_CONVENTION,
	},
};

export default meta;

type Story = StoryObj<typeof ConventionOverview>;

export const Default: Story = {};
