// Storybook stories for SurveyQuestionList: the four questions of a survey as numbered rows, each with its ⋯ menu as in
// the editor of a draft (Default). Without `getMenuItems` the rows have no menu, as on the "Vragen" tab of a sent survey.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { QUESTIONS } from '@/materials/dashboard/surveys/SurveyPage/SurveyPage.stories';

import SurveyQuestionList from './SurveyQuestionList';

const meta: Meta<typeof SurveyQuestionList> = {
	title: 'Dashboard/Surveys/SurveyQuestionList',
	component: SurveyQuestionList,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'The questions of a survey as numbered rows: the question, what kind it is, and in the editor a ⋯ menu per row. The editor of a draft and the "Vragen" tab of a sent survey both show it.',
			},
		},
	},
	args: {
		items: QUESTIONS,
		getMenuItems: () => [
			{
				label: 'Aanpassen',
				icon: 'edit',
				onClick: fn(),
			},
			{
				label: 'Verwijderen',
				icon: 'trash',
				isDanger: true,
				onClick: fn(),
			},
		],
	},
};

export default meta;

type Story = StoryObj<typeof SurveyQuestionList>;

export const Default: Story = {};
