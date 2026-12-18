// What happens on a con day itself: someone on the staff who is later than their shift starts. The database function
// (report_late) checks that the shift is theirs and has not started, and tells the event manager.

import { getSupabase } from '@/data/supabase';
import { useSave } from '@/data/useSave';
import { formatDate } from '@/lib/formatDates';

// The shift, and from when they are there.
type LateReport = {
	eventId: number;
	// When the shift starts.
	shiftStartsAt: Date;
	// From when they are there. Defaults to none: on time after all, which takes back what they said before.
	arrivesAt?: Date;
	// A line for who hears it. Defaults to none.
	note?: string;
	// Who hears it, for the toast.
	contactName: string;
};

const reportLate = async ({ eventId, shiftStartsAt, arrivesAt, note }: LateReport): Promise<void> => {
	await getSupabase().rpc('report_late', {
		target_event: eventId,
		shift_start: shiftStartsAt.toISOString(),
		arrival: arrivesAt?.toISOString(),
		note,
	}).throwOnError();
};

// Says from when someone is there for their shift, or that they are on time after all: "Ik ben later" on Start.
export const useReportLate = () => useSave({
	save: reportLate,
	success: ({ arrivesAt, contactName }) => (arrivesAt
		? `Verstuurd. ${contactName} weet dat je rond ${formatDate(arrivesAt, 'time')} komt.`
		: `Verstuurd. ${contactName} weet dat je op tijd bent.`),
	failure: 'Versturen lukte niet. Misschien is je shift net begonnen.',
	refresh: [['events']],
	refreshAfterFailure: true,
});
