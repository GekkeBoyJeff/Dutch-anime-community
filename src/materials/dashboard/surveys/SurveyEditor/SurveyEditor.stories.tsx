// Storybook stories for SurveyEditor: a draft with four questions, each on a page of its own and with its ⋯ menu,
// "Vraag toevoegen" and its settings (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { DRAFT_SURVEY, PAGES } from '@/materials/dashboard/surveys/SurveyPage/SurveyPage.stories';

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
				component: 'The editor of a survey draft: the questions on the left, each on a page of its own and with a ⋯ menu ("Aanpassen", "Eerder", "Later", "Dupliceren", "Verwijderen"), and its settings on the right. Every change saves the draft\'s pages as a whole. Without edit access to "Inhoud" (`canEdit`) the draft is only read.',
			},
			story: {
				inline: false,
				height: '40rem',
			},
		},
	},
	args: {
		survey: DRAFT_SURVEY,
		pages: PAGES,
		canEdit: true,
	},
};

export default meta;

type Story = StoryObj<typeof SurveyEditor>;

export const Default: Story = {};
