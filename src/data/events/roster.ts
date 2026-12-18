// The roster of a con: putting people in a block, fixing it, opening it again and sending it, picking your own blocks or
// passing on when you can, and asking out of a block with the event team's answer. The database functions
// (assign_to_block, send_roster, remind_staff, choose_blocks, pass_availability, request_withdrawal, decide_withdrawal)
// check who may do it and whether a block is full or begun.

import type { ConDayPart, ConEditionBlock, ConEditionDay, ConEditionStaff, ConEditionWithdrawal } from '@/data/events/conEdition';
import { getSupabase } from '@/data/supabase';
import { useSave } from '@/data/useSave';
import { formatDate, formatTimeSpan } from '@/lib/formatDates';
import { formatList } from '@/lib/formatList';
import { formatPeople } from '@/lib/formatPeople';
import { getFirstName } from '@/lib/members/getFirstName';

// The block, who goes in it, and its day, for the toast.
type BlockAssignment = {
	block: ConEditionBlock;
	people: ConEditionStaff[];
	// The day the block is on. Defaults to none: the toast leaves the weekday out.
	day?: ConEditionDay;
	// Whether the roster is still being dealt out: then nobody is told yet.
	isHidden: boolean;
};

const assignToBlock = async ({ block, people }: BlockAssignment): Promise<void> => {
	await getSupabase().rpc('assign_to_block', {
		target_block: block.id,
		target_staff: people.map((person) => person.id),
	}).throwOnError();
};

// Who is told that they were put in: whoever has an account, once the roster is not dealt out any more.
const formatTold = (people: ConEditionStaff[], isHidden: boolean): string => {
	const told = people.filter((person) => person.memberId !== undefined);

	if (isHidden) {
		return 'Niemand ziet het tot je verstuurt.';
	}

	if (told.length === 0) {
		return 'Zonder account komt er geen melding.';
	}

	return told.length === 1 ? `${getFirstName(told[0]?.name ?? '')} krijgt een melding.` : 'Ze krijgen een melding.';
};

// Puts people in a block together: the most per block counts for all of them.
export const useAssignToBlock = () => useSave({
	save: assignToBlock,
	success: ({ block, people, day, isHidden }) => {
		const names = formatList(people.map((person) => getFirstName(person.name)));
		const when = [day && formatDate(day.date, 'weekday'), formatTimeSpan(block.startsAt, block.endsAt)].filter(Boolean).join(' ');

		return `${names} ${people.length === 1 ? 'staat' : 'staan'} ${when} op de stand. ${formatTold(people, isHidden)}`;
	},
	failure: 'Inplannen lukte niet. Misschien is het blok net vol of begonnen.',
	refresh: [['events']],
	refreshAfterFailure: true,
});

// The block someone is taken out of.
type BlockRemoval = {
	block: ConEditionBlock;
	person: ConEditionStaff;
};

const removeFromBlock = async ({ block, person }: BlockRemoval): Promise<void> => {
	await getSupabase().from('roster_entries').delete().eq('block_id', block.id).eq('staff_id', person.id).throwOnError();
};

// Takes someone out of a block again while the roster is dealt out; once it is sent, only their own request does (RLS).
export const useRemoveFromBlock = () => useSave({
	save: removeFromBlock,
	failure: 'Weghalen lukte niet. Probeer het opnieuw.',
	refresh: [['events']],
});

const sendRoster = async (eventId: number): Promise<number> => {
	const { data } = await getSupabase().rpc('send_roster', { target_event: eventId }).throwOnError();

	return data;
};

// Sends the roster the event team dealt out: everyone with an account hears their blocks, and sees the roster from then.
export const useSendRoster = () => useSave({
	save: sendRoster,
	success: (_eventId, toldCount) => `Verstuurd. ${formatPeople(toldCount)} ${toldCount === 1 ? 'kreeg' : 'kregen'} een melding met hun blokken.`,
	failure: 'Versturen lukte niet. Probeer het opnieuw.',
	refresh: [['events']],
});

// The con, and who on its staff to remind.
type StaffReminder = {
	eventId: number;
	people: ConEditionStaff[];
};

const remindStaff = async ({ eventId, people }: StaffReminder): Promise<number> => {
	const { data } = await getSupabase().rpc('remind_staff', {
		target_event: eventId,
		target_staff: people.map((person) => person.id),
	}).throwOnError();

	return data;
};

// Reminds people on the staff to choose their blocks, or to pass on when they can: "Herinnering sturen".
export const useRemindStaff = () => useSave({
	save: remindStaff,
	success: (_reminder, toldCount) => `Herinnering gestuurd naar ${formatPeople(toldCount)}.`,
	failure: 'De herinnering is niet gestuurd. Probeer het opnieuw.',
	refresh: [['events']],
});

const fixRoster = async (eventId: number): Promise<void> => {
	await getSupabase()
		.from('con_editions')
		.update({ signup_closes_at: new Date().toISOString() })
		.eq('event_id', eventId)
		.throwOnError();
};

// Ends the choosing at once: "Nu vastzetten". "Weer openzetten" takes it back.
export const useFixRoster = () => useSave({
	save: fixRoster,
	success: 'Het rooster staat vast. De staff vult alleen nog een gat.',
	failure: 'Vastzetten lukte niet. Probeer het opnieuw.',
	refresh: [['events']],
});

// The con, and until when its staff signs up again.
type RosterReopening = {
	eventId: number;
	until: Date;
};

const reopenRoster = async ({ eventId, until }: RosterReopening): Promise<void> => {
	await getSupabase()
		.from('con_editions')
		.update({
			signup_closes_at: until.toISOString(),
			// A roster the event team deals out is hidden again until it is sent once more.
			roster_sent_at: null,
		})
		.eq('event_id', eventId)
		.throwOnError();
};

// Lets the staff pick blocks, or pass on when they can, again until a moment: "Weer openzetten" on a con's roster.
export const useReopenRoster = () => useSave({
	save: reopenRoster,
	success: ({ until }) => `Het rooster staat weer open, tot ${formatDate(until, 'weekdayDayTime')}.`,
	failure: 'Openzetten lukte niet. Probeer het opnieuw.',
	refresh: [['events']],
});

// What the viewer chose for one day.
type BlockChoice = {
	day: ConEditionDay;
	canCome: boolean;
	// The blocks they take that day; none are saved when they cannot come.
	blockIds: Set<number>;
	// Who on the event team sees the choice in "Staff", for the toast.
	contactName: string;
};

const chooseBlocks = async ({ day, canCome, blockIds }: BlockChoice): Promise<void> => {
	await getSupabase().rpc('choose_blocks', {
		target_day: day.id,
		can_come: canCome,
		chosen_blocks: canCome ? [...blockIds] : [],
	}).throwOnError();
};

// What the toast says once the choice is saved: that the event team sees they cannot come, or when they stand on the
// stand ("Je staat zaterdag 10:00 – 14:00 op de stand.").
const buildSavedTitle = ({ day, canCome, blockIds, contactName }: BlockChoice): string => {
	const weekday = formatDate(day.date, 'weekday');

	if (!canCome) {
		return `Opgeslagen: ${contactName} ziet in Staff dat je ${weekday} niet kunt.`;
	}

	const chosen = day.blocks.filter((block) => blockIds.has(block.id));
	const first = chosen[0];
	const last = chosen.at(-1);

	return first && last ? `Je staat ${weekday} ${formatTimeSpan(first.startsAt, last.endsAt)} op de stand.` : 'Opgeslagen.';
};

// Saves whether the member can come on one day of a con and which blocks they take: "Opslaan" on "Mijn blokken".
// choose_blocks() checks every choice again (a block that just filled up, a roster that is fixed), so after a refusal
// the events load again too, and the page shows the roster as it is now.
export const useChooseBlocks = () => useSave({
	save: chooseBlocks,
	success: (choice) => buildSavedTitle(choice),
	failure: 'Opslaan lukte niet. Misschien is een blok net vol of staat het rooster vast.',
	refresh: [['events']],
	refreshAfterFailure: true,
});

// What someone passes on about one day of the con.
export type PassedDay = {
	dayId: number;
	canCome: boolean;
	// The part of the day they can come. Defaults to none: the whole day.
	part?: ConDayPart;
};

type PassedAvailability = {
	eventId: number;
	days: PassedDay[];
	// A line for the event team, or empty.
	note: string;
};

const passAvailability = async ({ eventId, days, note }: PassedAvailability): Promise<void> => {
	await getSupabase().rpc('pass_availability', {
		target_event: eventId,
		days: days.map((day) => ({
			day_id: day.dayId,
			can_come: day.canCome,
			available_from: day.part?.from ?? null,
			available_until: day.part?.until ?? null,
		})),
		note: note.trim() || undefined,
	}).throwOnError();
};

// Passes on when the member can, on a con whose event team deals out the roster: "Doorgeven" on "Mijn blokken".
export const usePassAvailability = () => useSave({
	save: passAvailability,
	success: 'Doorgegeven. Je hoort het als je blokken er zijn.',
	failure: 'Doorgeven lukte niet. Misschien wordt het rooster al ingedeeld.',
	refresh: [['events']],
	refreshAfterFailure: true,
});

// Which blocks to get out of, and why.
type WithdrawalRequest = {
	blockIds: number[];
	// Why, in the viewer's own words. Defaults to none.
	reason?: string;
	// Who on the event team decides, for the toast. Defaults to none: the viewer made the con and decides it.
	contactName?: string;
};

const requestWithdrawal = async ({ blockIds, reason }: WithdrawalRequest): Promise<void> => {
	await getSupabase().rpc('request_withdrawal', {
		chosen_blocks: blockIds,
		reason,
	}).throwOnError();
};

// Asks out of blocks with a reason, also of several days at once: "Ik kan toch niet" on "Mijn blokken". Every stretch of
// blocks becomes a request of its own, and until the event team decides it, the member stays in.
export const useRequestWithdrawal = () => useSave({
	save: requestWithdrawal,
	success: ({ contactName }) => (contactName
		? `Verstuurd: ${contactName} beslist; tot dan sta je erop.`
		: 'Het staat bij “Te regelen vandaag”; tot je het regelt, sta je erop.'),
	failure: 'Versturen lukte niet. Probeer het opnieuw.',
	refresh: [['events']],
});

const removeRequest = async (requestId: number): Promise<void> => {
	await getSupabase().from('roster_withdrawals').delete().eq('id', requestId).throwOnError();
};

// Takes away the member's own request: one that is still open ("Vraag intrekken"), after which they simply stay in, or
// one that is answered and read ("Oké, ik blijf"), whose notice then goes. The screen shows it, so there is no toast.
export const useRemoveRequest = () => useSave({
	save: removeRequest,
	failure: 'Dat lukte niet. Probeer het opnieuw.',
	refresh: [['events']],
});

// The request, what was decided, and who asked, for the toast.
type WithdrawalDecision = {
	request: ConEditionWithdrawal;
	// A line for who asked, with the decision. Defaults to none.
	answer?: string;
	// True to take the person out of the roster, false to leave them in.
	isRemoved: boolean;
	// Their name. Defaults to none: the toast says "Deze persoon".
	name?: string;
};

const decideWithdrawal = async ({ request, isRemoved, answer }: WithdrawalDecision): Promise<void> => {
	await getSupabase().rpc('decide_withdrawal', {
		target_withdrawal: request.id,
		remove: isRemoved,
		answer,
	}).throwOnError();
};

// Decides on a request to get out: the panel beside the roster. Taken out leaves a gap the staff sees; staying in
// tells the member.
export const useDecideWithdrawal = () => useSave({
	save: decideWithdrawal,
	success: ({ isRemoved, name = 'Deze persoon' }) => (isRemoved
		? `${name} staat er niet meer in. De staff ziet het gat en kan het vullen.`
		: `${name} blijft staan en krijgt een melding.`),
	failure: 'Dat lukte niet. Misschien is de vraag net ingetrokken.',
	refresh: [['events']],
	refreshAfterFailure: true,
});
