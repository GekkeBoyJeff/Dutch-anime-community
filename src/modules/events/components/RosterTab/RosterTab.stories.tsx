import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { MILLISECONDS_PER_HOUR } from '@/lib/durations';
import type { ConEditionWithdrawal } from '@/modules/events/data/conEdition';
import { CON_TODAY, DEALT_CON, OPEN_CON, OWN_SHIFT, STAY_ASK } from '@/modules/events/eventsStoryData';

import RosterTab from './RosterTab';

// Third Member's request to get out of the last block of the day, which starts when the viewer's shift ends, as
// roster_withdrawals gives it.
export const ROSTER_REQUEST: ConEditionWithdrawal = {
	id: 71,
	staff_id: 13,
	starts_at: OWN_SHIFT.endsAt.toISOString(),
	ends_at: new Date(OWN_SHIFT.endsAt.getTime() + 2 * MILLISECONDS_PER_HOUR).toISOString(),
	reason: 'Mijn trein rijdt die middag niet.',
	answer: null,
	status: 'open',
	created_at: new Date(Date.now() - 2 * MILLISECONDS_PER_HOUR).toISOString(),
	decided_at: null,
	decided_by: null,
};

const meta: Meta<typeof RosterTab> = {
	title: 'Dashboard/Events/RosterTab',
	component: RosterTab,
	// Shared data, not stories: EventPage and "Mijn blokken" show the same request.
	excludeStories: ['ROSTER_REQUEST'],
	parameters: {
		// Deciding a request, filling a gap and opening the roster again save from the tab.
		dashboard: true,
		docs: {
			story: {
				inline: false,
				height: '44rem',
			},
		},
	},
	args: {
		edition: {
			...CON_TODAY,
			withdrawals: [ROSTER_REQUEST],
		},
		canEdit: true,
		contactName: 'Name Surname',
	},
};

export default meta;

type Story = StoryObj<typeof RosterTab>;

export const Default: Story = {};

export const Staff: Story = {
	args: {
		edition: CON_TODAY,
		canEdit: false,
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

export const Open: Story = {
	args: {
		edition: OPEN_CON,
	},
};

export const Dealing: Story = {
	args: {
		edition: DEALT_CON,
	},
};

export const Sent: Story = {
	args: {
		edition: {
			...DEALT_CON,
			settings: {
				...DEALT_CON.settings,
				roster_sent_at: new Date().toISOString(),
			},
			phase: 'fixed',
		},
	},
};

export const StaffWaiting: Story = {
	args: {
		edition: DEALT_CON,
		canEdit: false,
	},
};
