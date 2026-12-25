import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { PAGES } from '@/modules/surveys/surveysStoryData';

import SurveyPageHead from './SurveyPageHead';

const meta: Meta<typeof SurveyPageHead> = {
	title: 'Dashboard/Surveys/SurveyPageHead',
	component: SurveyPageHead,
	parameters: {
		column: 4,
	},
	args: {
		page: PAGES[1],
		pages: PAGES,
		place: 1,
		onItemsChange: fn(),
		onOpenRule: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof SurveyPageHead>;

export const Default: Story = {};

export const Sent: Story = {
	args: {
		onItemsChange: undefined,
	},
};
