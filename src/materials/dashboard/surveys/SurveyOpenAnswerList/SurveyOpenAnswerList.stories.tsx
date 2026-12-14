// Storybook stories for SurveyOpenAnswerList: the first eight of twelve answers with the search and "Meer laden"
// (Default), no answer yet (Empty), and the list when loading fails (Failed). Mock Service Worker answers the answers
// with how many match.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { OPEN_ANSWER_PAGES, OPEN_QUESTION } from '@/materials/dashboard/surveys/SurveyPage/SurveyPage.stories';

import SurveyOpenAnswerList from './SurveyOpenAnswerList';

const meta: Meta<typeof SurveyOpenAnswerList> = {
	title: 'Dashboard/Surveys/SurveyOpenAnswerList',
	component: SurveyOpenAnswerList,
	parameters: {
		layout: 'padded',
		dashboard: true,
		msw: [OPEN_ANSWER_PAGES],
		docs: {
			description: {
				component: 'The answers to one open question of a survey, without names: a search, and the answers eight at a time with "Meer laden". While a new search loads, the list keeps the answers it showed.',
			},
			story: {
				inline: false,
				height: '44rem',
			},
		},
	},
	args: {
		surveyId: 12,
		questionKey: OPEN_QUESTION.key,
	},
};

export default meta;

type Story = StoryObj<typeof SurveyOpenAnswerList>;

export const Default: Story = {};

export const Empty: Story = {
	parameters: {
		msw: [
			http.post('*/rest/v1/rpc/survey_open_answers', () => HttpResponse.json({
				total: 0,
				answers: [],
			})),
		],
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
