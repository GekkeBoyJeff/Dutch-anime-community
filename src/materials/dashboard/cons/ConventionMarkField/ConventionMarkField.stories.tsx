// Storybook stories for ConventionMarkField: a convention without a logo, whose letters come from its name (Default), and
// one with a logo (Logo). Press the square to open its panel.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import ConventionMarkField from './ConventionMarkField';

const meta: Meta<typeof ConventionMarkField> = {
	title: 'Dashboard/Cons/ConventionMarkField',
	component: ConventionMarkField,
	parameters: {
		docs: {
			description: {
				component: 'The square beside a convention\'s name in its dialog: its logo, or its letters on its colour. Pressing it opens a panel to upload or take away a logo, and to choose the letters and the colour.',
			},
		},
	},
	args: {
		shortName: '',
		suggestedShortName: 'CA',
		colour: 'teal',
		onShortNameChange: fn(),
		onColourChange: fn(),
		onLogoChange: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof ConventionMarkField>;

export const Default: Story = {};

export const Logo: Story = {
	args: {
		shortName: 'DAC',
		logo: {
			path: 'logo.svg',
			previewUrl: '/media/dac-logo-cutout.svg',
		},
	},
};
