// Storybook stories for SurveyOpenAnswerList: the first eight of twelve answers with the filter, the search and "Meer
// laden" (Default), no answer yet (Empty), and the list when loading fails (Failed). Mock Service Worker answers the
// answers with how many match.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { ANSWER_PAGES, IDEA_COUNT } from '@/materials/dashboard/surveys/SurveyAnswersPage/SurveyAnswersPage.stories';
import { OPEN_ANSWERS } from '@/materials/dashboard/surveys/SurveyPage/SurveyPage.stories';

import SurveyOpenAnswerList from './SurveyOpenAnswerList';

const meta: Meta<typeof SurveyOpenAnswerList> = {
	title: 'Dashboard/Surveys/SurveyOpenAnswerList',
	component: SurveyOpenAnswerList,
	parameters: {
		layout: 'padded',
		dashboard: true,
		msw: ANSWER_PAGES,
		docs: {
			description: {
				component: 'The answers to one open question of a survey, without names: the filter "Met een idee", a search, and the answers eight at a time with "Meer laden". While a new search loads, the list keeps the answers it showed.',
			},
			story: {
				inline: false,
				height: '44rem',
			},
		},
	},
	args: {
		surveyId: 12,
		questionId: 34,
		answered: OPEN_ANSWERS.length,
		ideaCount: IDEA_COUNT,
	},
};

export default meta;

type Story = StoryObj<typeof SurveyOpenAnswerList>;

export const Default: Story = {};

export const Empty: Story = {
	parameters: {
		msw: [
			http.get('*/rest/v1/survey_answers', () => HttpResponse.json([], {
				headers: {
					'content-range': '*/0',
					'access-control-expose-headers': 'content-range',
				},
			})),
		],
	},
	args: {
		answered: 0,
		ideaCount: 0,
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
