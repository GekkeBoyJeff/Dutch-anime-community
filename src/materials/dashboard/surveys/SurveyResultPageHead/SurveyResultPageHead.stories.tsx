// Storybook stories for SurveyResultPageHead: the head of "De stand", which only who said Ja on question 1 sees, with
// how many it showed to (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { PAGES } from '@/materials/dashboard/surveys/SurveyPage/SurveyPage.stories';
import { RESULT_PAGES } from '@/materials/dashboard/surveys/SurveyResultCard/SurveyResultCard.stories';

import SurveyResultPageHead from './SurveyResultPageHead';

const meta: Meta<typeof SurveyResultPageHead> = {
	title: 'Dashboard/Surveys/SurveyResultPageHead',
	component: SurveyResultPageHead,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'The head of one page of a sent survey\'s results: its number and name, the rule that can skip it, and how many people it showed to. The results and the survey\'s pdf both draw it.',
			},
		},
	},
	args: {
		item: RESULT_PAGES[1],
		pages: PAGES,
	},
};

export default meta;

type Story = StoryObj<typeof SurveyResultPageHead>;

export const Default: Story = {};
