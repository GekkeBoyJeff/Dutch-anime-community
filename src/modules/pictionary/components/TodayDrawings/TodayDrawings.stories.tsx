// Storybook stories for TodayDrawings: four rounds of today, three guessed and one not, each with its drawing, on a
// card as wide as the column beside the stack (Default), and large in a row of cards of their own, as the
// "Publieksscherm" shows them between rounds (Row).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { TODAY_DRAWINGS } from '@/modules/pictionary/pictionaryStoryData';

import TodayDrawings from './TodayDrawings';

const meta: Meta<typeof TodayDrawings> = {
	title: 'Dashboard/Pictionary/TodayDrawings',
	component: TodayDrawings,
	parameters: {
		column: 4,
		docs: {
			description: {
				component: 'The rounds of Anime Pictionary played today on this device, small on a card beside the stack and large in a row on the "Publieksscherm" between rounds: each drawing with its anime and how long it took to guess, or "Niet geraden". A round drawn on paper shows the anime\'s cover instead.',
			},
		},
	},
	args: {
		items: TODAY_DRAWINGS,
	},
};

export default meta;

type Story = StoryObj<typeof TodayDrawings>;

export const Default: Story = {};

export const Row: Story = {
	args: {
		layout: 'row',
	},
	parameters: {
		column: 12,
	},
};
