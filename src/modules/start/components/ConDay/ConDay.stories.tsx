import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { MILLISECONDS_PER_HOUR } from '@/lib/durations';
import {
	CON_EVENT,
	CON_TODAY,
	DONE_DAY,
	HOUR_NOW,
	LATE_CON,
	NIGHT_CON,
	NOW,
	OWN_SHIFT,
	STAY_ASK,
	TODAY_DAY,
	TWO_DAY_CON,
} from '@/modules/events/eventsStoryData';

import ConDay from './ConDay';

const meta: Meta<typeof ConDay> = {
	title: 'Dashboard/Start/ConDay',
	component: ConDay,
	parameters: {
		// "Mee naar huis" saves a tick by itself, so it needs the dashboard's query cache.
		dashboard: true,
		docs: {
			story: {
				inline: false,
				height: '52rem',
			},
		},
	},
	args: {
		edition: CON_TODAY,
		today: TODAY_DAY,
		canEditEvents: false,
		isPhone: false,
		now: new Date(NOW),
	},
};

export default meta;

type Story = StoryObj<typeof ConDay>;

export const Default: Story = {};

export const AtConvention: Story = {
	args: {
		edition: {
			...CON_TODAY,
			settings: {
				...CON_TODAY.settings,
				convention_id: 1,
			},
		},
	},
};

// Half an hour before the viewer's shift starts.
const BEFORE_SHIFT = new Date(OWN_SHIFT.startsAt.getTime() - MILLISECONDS_PER_HOUR / 2);

export const BeforeShift: Story = {
	args: {
		now: BEFORE_SHIFT,
	},
};

export const Later: Story = {
	args: {
		edition: LATE_CON,
		now: BEFORE_SHIFT,
	},
};

export const EventTeamLater: Story = {
	args: {
		edition: LATE_CON,
		canEditEvents: true,
	},
};

export const Asked: Story = {
	args: {
		edition: {
			...CON_TODAY,
			shiftAsks: [STAY_ASK],
		},
	},
};

export const EventTeam: Story = {
	args: {
		canEditEvents: true,
	},
};

export const EventTeamBeforeShift: Story = {
	args: {
		edition: {
			...CON_TODAY,
			loaded: {
				...CON_EVENT,
				event: {
					...CON_EVENT.event,
					created_by: 1,
				},
			},
		},
		canEditEvents: true,
		now: BEFORE_SHIFT,
	},
};

export const DayDone: Story = {
	args: {
		edition: {
			...CON_TODAY,
			days: [DONE_DAY],
		},
		today: DONE_DAY,
	},
};

export const RosterNotSent: Story = {
	args: {
		edition: {
			...CON_TODAY,
			settings: {
				...CON_TODAY.settings,
				team_fills_roster: true,
			},
			days: [
				{
					...TODAY_DAY,
					blocks: [],
				},
			],
			phase: 'dealing',
		},
	},
};

export const DayDoneNight: Story = {
	args: {
		edition: NIGHT_CON,
		today: DONE_DAY,
	},
};

export const EventTeamClosed: Story = {
	args: {
		edition: TWO_DAY_CON,
		canEditEvents: true,
		now: new Date(HOUR_NOW + 4 * MILLISECONDS_PER_HOUR),
	},
};
