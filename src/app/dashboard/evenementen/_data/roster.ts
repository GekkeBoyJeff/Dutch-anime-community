// The roster of a con: putting someone in a block, opening it again, picking your own blocks, and asking out of one with
// the event team's answer. The database functions (assign_to_block, choose_blocks, request_withdrawal,
// decide_withdrawal) check who may do it and whether a block is full or begun.

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { formatDate } from '@/lib/formatDates';
import { formatTimeSpan, formatWeekday } from '@/lib/loadConvention';
import type { ConventionBlock, ConventionDay, ConventionStaff, ConventionWithdrawal } from '@/lib/loadConvention';
import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';

import { useSave } from '../../_data/useSave';

// The block, who goes in it, and its day, for the toast.
type BlockAssignment = {
	block: ConventionBlock;
	person: ConventionStaff;
	// The day the block is on. Defaults to none: the toast leaves the weekday out.
	day?: ConventionDay;
};

const assignToBlock = async ({ block, person }: BlockAssignment): Promise<void> => {
	await getSupabase().rpc('assign_to_block', {
		target_block: block.id,
		target_staff: person.id,
	}).throwOnError();
};

// Puts someone in a block: a gap in the roster. A member is told; someone without an account is not.
export const useAssignToBlock = () => useSave({
	save: assignToBlock,
	success: ({ block, person, day }) => {
		const until = formatTimeSpan(block.startsAt, block.endsAt).split(' – ')[1];

		return `${person.name} staat ${day ? formatWeekday(day).toLowerCase() : ''} tot ${until}.${person.memberId ? ' Die krijgt een melding.' : ''}`;
	},
	failure: 'Inplannen lukte niet. Misschien is het blok net vol of begonnen.',
	refresh: [['events']],
});

// The con, and until when its staff signs up again.
type RosterReopening = {
	eventId: number;
	until: Date;
};

const reopenRoster = async ({ eventId, until }: RosterReopening): Promise<void> => {
	await getSupabase()
		.from('conventions')
		.update({ signup_closes_at: until.toISOString() })
		.eq('event_id', eventId)
		.throwOnError();
};

// Lets the staff pick blocks again until a moment: "Weer openzetten" on a con's roster.
export const useReopenRoster = () => useSave({
	save: reopenRoster,
	success: ({ until }) => `De staff kiest weer zelf, tot ${formatDate(until, 'weekdayDayTime')}.`,
	failure: 'Openzetten lukte niet. Probeer het opnieuw.',
	refresh: [['events']],
});

// What the viewer chose for one day.
type BlockChoice = {
	day: ConventionDay;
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
	const weekday = formatWeekday(day).toLowerCase();

	if (!canCome) {
		return `Opgeslagen. ${contactName} ziet in Staff dat je ${weekday} niet kunt.`;
	}

	const chosen = day.blocks.filter((block) => blockIds.has(block.id));
	const first = chosen[0];
	const last = chosen.at(-1);

	return first && last ? `Je staat ${weekday} ${formatTimeSpan(first.startsAt, last.endsAt)} op de stand.` : 'Opgeslagen.';
};

// Saves whether the member can come on one day of a con and which blocks they take: "Opslaan" on "Mijn blokken".
// choose_blocks() checks every choice again (a block that just filled up, a roster that is fixed), so after a refusal
// the events load again too, and the page shows the roster as it is now.
export const useChooseBlocks = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: chooseBlocks,
		// The toast shows as soon as the choice is saved; the save stays pending until the events have loaded again.
		onSuccess: (_data, choice) => {
			notify({ title: buildSavedTitle(choice) });

			return queryClient.invalidateQueries({ queryKey: ['events'] });
		},
		onError: () => {
			notify({
				title: 'Opslaan lukte niet. Misschien is een blok net vol of staat het rooster vast.',
				type: 'error',
			});

			return queryClient.invalidateQueries({ queryKey: ['events'] });
		},
	});
};

// Which blocks to get out of, and why.
type WithdrawalRequest = {
	blockIds: number[];
	// Why, in the viewer's own words. Defaults to none.
	reason?: string;
	// Who on the event team decides, for the toast.
	contactName: string;
};

const requestWithdrawal = async ({ blockIds, reason }: WithdrawalRequest): Promise<void> => {
	await getSupabase().rpc('request_withdrawal', {
		chosen_blocks: blockIds,
		reason,
	}).throwOnError();
};

// Asks out of blocks with a reason: "Eruit?" on "Mijn blokken". Until the event team decides, the member stays in.
export const useRequestWithdrawal = () => useSave({
	save: requestWithdrawal,
	success: ({ contactName }) => `Verstuurd. ${contactName} beslist; tot dan sta je erop.`,
	failure: 'Versturen lukte niet. Probeer het opnieuw.',
	refresh: [['events']],
});

// The request, what was decided, and who asked, for the toast.
type WithdrawalDecision = {
	request: ConventionWithdrawal;
	// True to take the person out of the roster, false to leave them in.
	isRemoved: boolean;
	// Their name. Defaults to none: the toast says "Deze persoon".
	name?: string;
};

const decideWithdrawal = async ({ request, isRemoved }: WithdrawalDecision): Promise<void> => {
	await getSupabase().rpc('decide_withdrawal', {
		target_withdrawal: request.id,
		remove: isRemoved,
	}).throwOnError();
};

// Decides on a request to get out: the panel beside the roster. Taken out leaves a gap the staff sees; staying in
// tells the member.
export const useDecideWithdrawal = () => useSave({
	save: decideWithdrawal,
	success: ({ isRemoved, name = 'Deze persoon' }) => (isRemoved
		? `${name} staat er niet meer in. De staff ziet het gat en kan het vullen.`
		: `${name} blijft staan en krijgt een melding.`),
	failure: 'Dat lukte niet. Probeer het opnieuw.',
	refresh: [['events']],
});
