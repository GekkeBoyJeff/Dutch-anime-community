// Storybook stories for CardNameField: a name filled in (Default), and a name that is missing (Missing).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import CardNameField from './CardNameField';

const meta: Meta<typeof CardNameField> = {
	title: 'Dashboard/Me/CardNameField',
	component: CardNameField,
	parameters: {
		dashboardPanel: true,
		docs: { description: { component: 'The name on your member card. Empty, the card shows the name on Discord.' } },
	},
	args: {
		label: 'Naam',
		value: 'Name Surname',
		discordName: 'Name',
		description: 'Je Discord-naam @namesurname staat er altijd onder.',
		onValueChange: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof CardNameField>;

export const Default: Story = {};

export const Missing: Story = {
	args: {
		value: '',
		error: 'Je kaart heeft een naam nodig.',
	},
};
