// Storybook stories for SendSurveyDialog: a draft sent from its editor (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import SendSurveyDialog from './SendSurveyDialog';

const meta: Meta<typeof SendSurveyDialog> = {
	title: 'Dashboard/Surveys/SendSurveyDialog',
	component: SendSurveyDialog,
	args: {
		onClose: fn(),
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
		open: true,
		title: 'Wat wil je volgend jaar doen?',
		questionCount: 4,
		items: [
			{
				value: 'everyone',
				label: 'Alle leden',
				description: 'Iedereen',
				icon: 'users',
			},
			{
				value: 'meetup_visitors',
				label: 'Wie naar een meetup kwam',
				description: 'Dit jaar',
				icon: 'calendar',
			},
			{
				value: 'staff',
				label: 'De staff',
				description: '14 mensen',
				icon: 'users',
			},
		],
		url: 'https://dutchanimecommunity.nl/enquete/?id=12',
		fillModes: ['anonymous', 'discord_name', 'account'],
		closingDay: '30 november',
		isPending: false,
	},
};
