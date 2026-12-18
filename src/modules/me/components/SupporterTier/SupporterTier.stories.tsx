// Storybook stories for SupporterTier: the card "Supporter" on "Jij" of a member who gave € 9,00 in all, Kaikei since
// March 2025, with the tiers as a path (Default), and of a member who never gave, "Steun DAC" with the path still open
// (NoDonation); and the same card on "Start", only the row (Row).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import SupporterTier from './SupporterTier';

const meta: Meta<typeof SupporterTier> = {
	title: 'Dashboard/Me/SupporterTier',
	component: SupporterTier,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'The card "Supporter" on "Jij" and "Start": your supporter tier and since when you give, or "Steun DAC" without one, as a row that leads to "Jij › Supporter"; on "Jij" the three tiers stand under it as a path that is gold up to yours (`layout="path"`), on "Start" only the row (`layout="row"`).',
			},
		},
	},
	args: {
		support: {
			tier: 'kaikei',
			since: '2025-03-02',
			totalCents: 900,
			mayBeOnThankYouWall: true,
		},
	},
};

export default meta;

type Story = StoryObj<typeof SupporterTier>;

export const Default: Story = {};

export const NoDonation: Story = {
	args: {
		support: {
			totalCents: 0,
			mayBeOnThankYouWall: false,
		},
	},
};

export const Row: Story = {
	args: {
		layout: 'row',
	},
};
