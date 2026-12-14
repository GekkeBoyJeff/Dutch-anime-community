// Storybook stories for QuoteList: three answers to an open question of a survey, one under the other with who wrote
// them (Default), and six as a grid of small cards, as a survey's results show them (Grid).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import QuoteList from './QuoteList';

const meta: Meta<typeof QuoteList> = {
	title: 'Dashboard/QuoteList',
	component: QuoteList,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'Quotes together: one under the other, kept apart by a line, the first flush with what is above it; or with `variant` grid as small cards, three in a row on a desktop.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof QuoteList>;

export const Default: Story = {
	args: {
		items: [
			{
				text: 'Meer spelletjes op de stand, en een plek om even te zitten.',
				caption: 'Anoniem',
			},
			{
				text: 'Een meetup in het zuiden zou leuk zijn.',
				caption: 'Ingelogd · Second Member',
			},
			{
				text: 'Niks, het was top.',
				caption: 'Anoniem',
			},
		],
	},
};

export const Grid: Story = {
	args: {
		variant: 'grid',
		items: [
			{
				text: 'Dank jullie wel, ik heb drie nieuwe vrienden gemaakt bij Pictionary!',
				caption: 'Discord-naam',
			},
			{
				text: 'Kunnen jullie ook iets doen op een andere con?',
				caption: 'Anoniem',
			},
			{
				text: 'De fotobooth met de lantaarns was zo mooi, mijn foto hangt boven mijn bed.',
				caption: 'Anoniem',
			},
			{
				text: 'Ik wil volgend jaar helpen bij de stand.',
				caption: 'Ingelogd · Second Member',
			},
			{
				text: 'Meer meetups in het oosten van het land graag.',
				caption: 'Anoniem',
			},
			{
				text: 'De mascotte als knuffel verkopen alsjeblieft.',
				caption: 'Anoniem',
			},
		],
	},
};
