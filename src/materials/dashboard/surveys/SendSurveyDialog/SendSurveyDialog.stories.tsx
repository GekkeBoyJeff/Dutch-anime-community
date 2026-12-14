// Storybook stories for SendSurveyDialog: the survey after a con, with six questions on three pages, sent from its
// editor (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { EDITOR_PAGES } from '@/materials/dashboard/surveys/SurveyEditorPage/SurveyEditorPage.stories';

import SendSurveyDialog from './SendSurveyDialog';

const meta: Meta<typeof SendSurveyDialog> = {
	title: 'Dashboard/Surveys/SendSurveyDialog',
	component: SendSurveyDialog,
	args: {
		onClose: fn(),
		onSend: fn(),
	},
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: 'Enquête versturen: who gets a push and the link to share yourself. After sending, nobody can change the survey.',
			},
			// An open dialog covers the page, so each story gets its own frame on the docs page.
			story: {
				inline: false,
				iframeHeight: 720,
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof SendSurveyDialog>;

export const Default: Story = {
	args: {
		title: 'Hoe was Dutch Comic Con zomer?',
		pages: EDITOR_PAGES,
		items: [
			{
				value: 'everyone',
				label: 'Alle leden',
				description: 'Iedereen',
				icon: 'users',
			},
			{
				value: 'scanned',
				label: 'Wie op de con was',
				description: 'Dutch Comic Con zomer',
				icon: 'calendar',
			},
			{
				value: 'con_staff',
				label: 'De staff',
				description: '38 mensen',
				icon: 'users',
			},
		],
		url: 'https://dutchanimecommunity.nl/enquete/?id=14',
		fillModes: ['anonymous', 'discord_name', 'account'],
		closesOn: '2099-11-30',
		isPending: false,
	},
};
