// Storybook stories for ConDayNumbers: the con's numbers of today for the event team while the stand is open, with the
// time it is still open (Default). The con day is today, so the time is counted from the moment the story opens.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { CON_TODAY, TODAY_DAY } from '@/materials/dashboard/start/ConDay/ConDay.stories';

import ConDayNumbers from './ConDayNumbers';

const meta: Meta<typeof ConDayNumbers> = {
	title: 'Dashboard/Start/ConDayNumbers',
	component: ConDayNumbers,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'The con\'s numbers of today for the event team, under the greeting on Start on a con day: how long the stand is still open, the cards scanned, the first times and who stands there now by the roster. Once the day is over, the open places of the next day take the place of who stands there.',
			},
		},
	},
	args: {
		edition: CON_TODAY,
		today: TODAY_DAY,
		scans: {
			scanned: 96,
			firstTime: 23,
		},
		isPhone: false,
		now: new Date(),
	},
};

export default meta;

type Story = StoryObj<typeof ConDayNumbers>;

export const Default: Story = {};
