// Storybook stories for SupporterTier: the card "Supporter" of a member who gave € 9,00 in all, Kaikei since March 2025
// (Default), and of a member who never gave, "Steun DAC" with the path still open (NoDonation).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import SupporterTier from './SupporterTier';

const meta: Meta<typeof SupporterTier> = {
	title: 'Dashboard/Me/SupporterTier',
	component: SupporterTier,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'The card "Supporter" on "Jij": your supporter tier and since when you give, over the three tiers as a path that is gold up to yours, or "Steun DAC" without one. The whole card leads to "Jij › Supporter".',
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
