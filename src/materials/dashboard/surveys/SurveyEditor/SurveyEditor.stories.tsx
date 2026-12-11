// Storybook stories for SurveyEditor: a draft with four questions, each with its ⋯ menu, "Vraag toevoegen" and its
// settings (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { DRAFT_SURVEY, QUESTIONS } from '@/materials/dashboard/surveys/SurveyPage/SurveyPage.stories';

import SurveyEditor from './SurveyEditor';

const meta: Meta<typeof SurveyEditor> = {
	title: 'Dashboard/Surveys/SurveyEditor',
	component: SurveyEditor,
	parameters: {
		layout: 'padded',
		// Its saves refresh the surveys, so it needs the dashboard's query cache.
		dashboard: true,
		docs: {
			description: {
				component: 'The editor of a survey draft: the questions on the left, each with a ⋯ menu ("Aanpassen", "Eerder", "Later", "Dupliceren", "Verwijderen"), and its settings on the right. Without edit access to "Inhoud" (`canEdit`) the draft is only read.',
			},
			story: {
				inline: false,
				height: '40rem',
			},
		},
	},
	args: {
		survey: DRAFT_SURVEY,
		questions: QUESTIONS,
		canEdit: true,
	},
};

export default meta;

type Story = StoryObj<typeof SurveyEditor>;

export const Default: Story = {};
