// What happens on a con day itself: someone on the staff who is later than their shift starts, and the event team asking
// who can fill an open place, with the staff's answer. The database functions (report_late, ask_staff, answer_ask) check
// whose shift it is and whether the block is full or begun, and tell whoever it is about.

import type { ConEditionBlock, ConEditionStaff } from '@/data/events/conEdition';
import { getSupabase } from '@/data/supabase';
import { useSave } from '@/data/useSave';
import { formatDate } from '@/lib/formatDates';
import { formatList } from '@/lib/formatList';
import { getFirstName } from '@/lib/members/getFirstName';

// The shift, and from when they are there.
type LateReport = {
	eventId: number;
	// When the shift starts.
	shiftStartsAt: Date;
	// From when they are there. Defaults to none: on time after all, which takes back what they said before.
	arrivesAt?: Date;
	// A line for who hears it. Defaults to none.
	note?: string;
	// Who hears it, for the toast. Defaults to none: the viewer made the con, so only the roster says it.
	contactName?: string;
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
	success: ({ arrivesAt, contactName }) => {
		const when = arrivesAt ? `rond ${formatDate(arrivesAt, 'time')} komt` : 'op tijd bent';

		return contactName ? `Verstuurd: ${contactName} weet dat je ${when}.` : `In het rooster staat nu dat je ${when}.`;
	},
	failure: 'Versturen lukte niet. Misschien is je shift net begonnen.',
	refresh: [['events']],
	refreshAfterFailure: true,
});

// The block with the open place, and who on the staff is asked.
type StaffAsk = {
	block: ConEditionBlock;
	people: ConEditionStaff[];
};

const askStaff = async ({ block, people }: StaffAsk): Promise<void> => {
	await getSupabase().rpc('ask_staff', {
		target_block: block.id,
		target_staff: people.map((person) => person.id),
	}).throwOnError();
};

// Asks people whether they can fill an open place: "Vraag 3 mensen" in the panel beside the roster. Whoever says yes
// first stands in it.
export const useAskStaff = () => useSave({
	save: askStaff,
	success: ({ people }) => `Gevraagd aan ${formatList(people.map((person) => getFirstName(person.name)))}. Wie het eerst ja zegt, staat erin.`,
	failure: 'Vragen lukte niet. Misschien is het blok net vol of begonnen.',
	refresh: [['events']],
	refreshAfterFailure: true,
});

// Which ask, the answer to it, and what to say once the viewer stands in the block ("Je staat erin tot 16:00.").
type AskAnswer = {
	askId: number;
	canHelp: boolean;
	successText: string;
};

// Whether the viewer stands in the block now: false after a no, or when someone else was first.
const answerAsk = async ({ askId, canHelp }: AskAnswer): Promise<boolean> => {
	const { data } = await getSupabase().rpc('answer_ask', {
		target_ask: askId,
		can_help: canHelp,
	}).throwOnError();

	return data;
};

// Says whether the viewer can fill the place they were asked for: "Ik blijf" and "Ik kan niet" on Start.
export const useAnswerAsk = () => useSave({
	save: answerAsk,
	success: ({ canHelp, successText }, isIn) => {
		if (isIn) {
			return successText;
		}

		return canHelp ? 'Iemand was je net voor. Je hoeft niets te doen.' : 'Doorgegeven. Dank je dat je keek.';
	},
	failure: 'Doorgeven lukte niet. Misschien is het blok net begonnen.',
	refresh: [['events']],
	refreshAfterFailure: true,
});

const readAsk = async (askId: number): Promise<void> => {
	await getSupabase().from('shift_ask_answers').update({ read_at: new Date().toISOString() }).eq('ask_id', askId).throwOnError();
};

// Puts away that someone else was first: "Oké" on Start. RLS lets it touch only the viewer's own answer.
export const useReadAsk = () => useSave({
	save: readAsk,
	failure: 'Dat lukte niet. Probeer het opnieuw.',
	refresh: [['events']],
});
