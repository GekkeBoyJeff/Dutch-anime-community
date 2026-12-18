// Storybook stories for AnswerBars: the answers to one survey question as filled rows, the most picked in yellow, one
// with the follow-up question it opens and one with a button that shows while the pointer is on it (Default), and the
// low rows without counts, as a tile shows how a survey was filled in (Small).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import AnswerBars from './AnswerBars';

const meta: Meta<typeof AnswerBars> = {
	title: 'Dashboard/AnswerBars',
	component: AnswerBars,
	parameters: {
		layout: 'padded',
		column: 7,
		docs: {
			description: {
				component: 'The answers to one survey question as rows, each filled as far as its share of the people who answered, the most picked in yellow, with its percentage and how many picked it. A row can have a quieter `detail` after its words, a `note` beside them (the follow-up question the answer opens, as a pill or with `isIconOnly` only its icon) and an `action` that shows while the pointer is on the row. `size` small leaves the count out.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof AnswerBars>;

export const Default: Story = {
	args: {
		total: 200,
		items: [
			{
				label: 'Ja',
				count: 128,
			},
			{
				label: 'Misschien',
				count: 52,
			},
			{
				label: 'Nee',
				count: 20,
				note: {
					value: 'Waarom niet? · 14',
					icon: 'branch',
				},
				action: {
					value: 'Alleen Nee',
					icon: 'filter',
					variant: 'tertiary',
					size: 'compact',
					onClick: fn(),
				},
			},
		],
	},
};

export const Small: Story = {
	parameters: {
		column: 4,
	},
	args: {
		total: 214,
		size: 'small',
		items: [
			{
				label: 'Anoniem',
				count: 131,
			},
			{
				label: 'Discord-naam',
				count: 64,
			},
			{
				label: 'Ingelogd',
				count: 19,
			},
		],
	},
};
