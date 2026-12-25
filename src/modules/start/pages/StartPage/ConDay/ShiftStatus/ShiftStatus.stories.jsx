import { CON_TODAY, LATE_CON, OWN_SHIFT } from '@/modules/events/eventsStoryData';

import ShiftStatus from './ShiftStatus';

const meta = {
	title: 'Dashboard/Start/ShiftStatus',
	component: ShiftStatus,
	parameters: {
		dashboard: true,
		column: 5,
	},
	args: {
		edition: CON_TODAY,
		shift: OWN_SHIFT,
	},
};

export default meta;

export const Default = {};

export const Later = {
	args: {
		edition: LATE_CON,
	},
};

export const AskedOut = {
	args: {
		edition: {
			...CON_TODAY,
			withdrawals: [
				{
					id: 91,
					staff_id: 11,
					starts_at: OWN_SHIFT.startsAt.toISOString(),
					ends_at: OWN_SHIFT.endsAt.toISOString(),
					reason: null,
					status: 'open',
					created_at: OWN_SHIFT.startsAt.toISOString(),
					decided_at: null,
					decided_by: null,
					answer: null,
				},
			],
		},
	},
};
