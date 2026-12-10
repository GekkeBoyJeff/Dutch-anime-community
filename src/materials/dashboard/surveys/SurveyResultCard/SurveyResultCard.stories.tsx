// Storybook stories for SurveyResultCard: a choice question with its bars (Default), and an open question with its
// first answers and the link to all of them (OpenQuestion).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import SurveyResultCard from './SurveyResultCard';

const meta: Meta<typeof SurveyResultCard> = {
	title: 'Dashboard/Surveys/SurveyResultCard',
	component: SurveyResultCard,
	parameters: {
		layout: 'padded',
		column: 7,
		docs: {
			description: {
				component: 'The results of one question of a survey in a card: the first answers of an open question with a link to all of them, or the bars of a choice or a rating.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof SurveyResultCard>;

export const Default: Story = {
	args: {
		result: {
			question: {
				id: 31,
				survey_id: 12,
				position: 1,
				kind: 'single',
				title: 'Wat wil je volgend jaar doen?',
				items: ['Spelletjesmiddag', 'Samen naar de bios', 'Karaoke', 'Cosplay-fotoshoot', 'Picknick'],
				is_required: true,
			},
			answered: 612,
			counts: [233, 147, 104, 86, 42],
			firstAnswers: [],
		},
	},
};

export const OpenQuestion: Story = {
	parameters: {
		column: 5,
	},
	args: {
		result: {
			question: {
				id: 34,
				survey_id: 12,
				position: 4,
				kind: 'open',
				title: 'Wat kunnen we beter doen?',
				items: [],
				is_required: false,
			},
			answered: 88,
			counts: [],
			firstAnswers: [
				'Meer meetups in het oosten van het land.',
				'Een karaoke-avond met alleen anime-openings.',
				'Mijn trein naar huis gaat om 15:30, dus graag eerder beginnen.',
			],
		},
	},
};
