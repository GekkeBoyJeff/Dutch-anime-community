import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { PAGES, RESULT_PAGES } from '@/modules/surveys/surveysStoryData';

import SurveyResultPageHead from './SurveyResultPageHead';

const meta: Meta<typeof SurveyResultPageHead> = {
	title: 'Dashboard/Surveys/SurveyResultPageHead',
	component: SurveyResultPageHead,
	args: {
		item: RESULT_PAGES[1],
		pages: PAGES,
	},
};

export default meta;

type Story = StoryObj<typeof SurveyResultPageHead>;

export const Default: Story = {};
