// Storybook stories for EditionNameStep: a con of a convention, with the convention's picture (Default), and a one-off con
// that asks its place and a photo (OneOff). The page keeps the con, so typing here changes nothing.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { EDITION, EDITION_START } from '@/materials/dashboard/events/EditionCheckStep/EditionCheckStep.stories';

import EditionNameStep from './EditionNameStep';

const meta: Meta<typeof EditionNameStep> = {
	title: 'Dashboard/Events/EditionNameStep',
	component: EditionNameStep,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'The step "Naam en foto" of a con: what it is called, for a one-off con where it is, and its picture: the convention\'s, or a photo of one\'s own.',
			},
		},
	},
	args: {
		form: EDITION,
		start: EDITION_START,
		onFormChange: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof EditionNameStep>;

export const Default: Story = {};

export const OneOff: Story = {
	args: {
		start: {},
	},
};
