// Storybook stories for GoldLines: the large drawing that moves softly behind a member card (Default), the same with its
// stars close to the card in four colours, for the stage of a card (Stage), the one around Amelia on the splash screen
// (Splash), and the small one that stands still behind a photo drawn as a print (Print).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import GoldLines from './GoldLines';

const meta: Meta<typeof GoldLines> = {
	title: 'Basics/GoldLines',
	component: GoldLines,
	parameters: {
		// The lines stand behind what another part holds; here that part is empty.
		stage: true,
		docs: {
			description: {
				component: 'Thin gold rays, rings and stars behind a member card or a print. Decoration only: it takes no room, cannot be pressed and is skipped by a screen reader. The lines behind a card move softly, and stand still for who asks for less motion.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof GoldLines>;

export const Default: Story = {};

export const Stage: Story = {
	args: {
		variant: 'stage',
	},
};

export const Splash: Story = {
	args: {
		variant: 'splash',
	},
};

export const Print: Story = {
	args: {
		variant: 'print',
	},
};
