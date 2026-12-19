// Storybook stories for CardAboutField: a few words filled in.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import CardAboutField from './CardAboutField';

const meta: Meta<typeof CardAboutField> = {
	title: 'Dashboard/Me/CardAboutField',
	component: CardAboutField,
	parameters: {
		dashboardPanel: true,
		docs: { description: { component: 'What someone in the team writes about themselves, for the back of their card on Het team.' } },
	},
	args: {
		value: 'Staat sinds 2024 op de stand. Help je graag op weg bij de fotobooth.',
		onValueChange: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof CardAboutField>;

export const Default: Story = {};
