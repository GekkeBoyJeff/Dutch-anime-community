// The closing under every answer from "Berichten": DAC's, the one for everyone, and each member's own. RLS gives DAC's
// closing to everyone who may open Berichten and lets only the web developers change it; each of them reads and writes
// only their own. "Berichten › Afsluiting" changes them, and the answer field puts the one that applies under every
// answer, with the name of who answers filled in (src/modules/messages/lib/fillClosing.ts).
// list_own_mail_closing_members() tells the web developers who uses a closing of their own, and list_mailbox_holders()
// gives them and the Oyabun the members whose name the preview can show.

import type { QueryData } from '@supabase/supabase-js';
import { queryOptions } from '@tanstack/react-query';

import { getSupabase } from '@/data/supabase';
import { SAVE_FAILURE, useSave } from '@/data/useSave';
import type { OwnMember } from '@/data/viewer';
import type { PossibleMailboxHolder } from '@/modules/messages/data/mailboxes';

const selectClosings = () => getSupabase().from('mail_closings').select('member_id, body, is_used');

const selectOwnClosingMembers = () => getSupabase().rpc('list_own_mail_closing_members', undefined, { get: true });

// A stored closing: DAC's (member_id null) or the member's own, with whether their answers get it.
export type MailClosing = QueryData<ReturnType<typeof selectClosings>>[number];

// A member whose answers get their own closing, with their name and Discord photo.
export type OwnClosingMember = QueryData<ReturnType<typeof selectOwnClosingMembers>>[number];

// The closings as "Berichten › Afsluiting" and the answer field show them.
export type LoadedMailClosings = {
	// DAC's closing, the one for everyone, with {name}.
	everyone: string;
	// The member's own closing; null while they never wrote one.
	own: MailClosing | null;
	// For a web developer, the members whose answers get their own closing; null for anyone else.
	ownClosingMembers: OwnClosingMember[] | null;
	// For a web developer and the Oyabun, the members whose name the preview can show ("Bekijk als"), the member first
	// when they may not hold a mailbox themselves; null for anyone else.
	previewMembers: PossibleMailboxHolder[] | null;
};

// What "Opslaan" on "Berichten › Afsluiting" saves: DAC's closing when a web developer changed it, the member's own
// when they changed it or chose it, or both.
type MailClosingsChange = {
	// The member who saves: their own closing is theirs.
	ownMemberId: number;
	// DAC's closing, with {name}. Defaults to none: unchanged.
	everyone?: string;
	// Their own closing. Defaults to none: unchanged.
	own?: OwnMailClosingChange;
};

// A member's own closing as it is saved.
type OwnMailClosingChange = {
	body: string;
	// Whether their answers get it ("Mijn eigen") or DAC's ("Die van DAC").
	is_used: boolean;
	// Whether they had one already: it is then changed, else made. A closing never changes hands, so it is never
	// written over in one go (upsert), which would set its member too.
	isStored: boolean;
};

// Who may hold a mailbox, with the member added first when they are not one of them, so their own name is always a
// choice in the preview.
const addOwnPreviewMember = (holders: PossibleMailboxHolder[], own: OwnMember): PossibleMailboxHolder[] => {
	if (holders.some((holder) => holder.id === own.id)) {
		return holders;
	}

	return [
		{
			id: own.id,
			name: own.name,
			avatar_url: own.avatarUrl ?? '',
			rank: own.rank,
		},
		...holders,
	];
};

const loadMailClosings = async (own: OwnMember): Promise<LoadedMailClosings> => {
	// list_mailbox_holders() answers a web developer and the Oyabun alone.
	const canViewAs = own.isWebDeveloper || own.isOyabun;
	const [closingResult, ownClosingMemberResult, previewMemberResult] = await Promise.all([
		selectClosings().throwOnError(),
		own.isWebDeveloper ? selectOwnClosingMembers().throwOnError() : undefined,
		canViewAs ? getSupabase().rpc('list_mailbox_holders', undefined, { get: true }).throwOnError() : undefined,
	]);
	const everyone = closingResult.data.find((closing) => closing.member_id === null);

	// The migration makes DAC's closing, and RLS gives it to everyone who may open Berichten; nobody else opens this page
	// or an answer field.
	if (!everyone) {
		throw new Error('The closing for everyone is not readable.');
	}

	return {
		everyone: everyone.body,
		own: closingResult.data.find((closing) => closing.member_id !== null) ?? null,
		ownClosingMembers: ownClosingMemberResult?.data ?? null,
		previewMembers: previewMemberResult ? addOwnPreviewMember(previewMemberResult.data, own) : null,
	};
};

// DAC's closing and the member's own, for "Berichten › Afsluiting" and for the answer field under every open form or
// conversation; for a web developer also who uses their own, and for a web developer and the Oyabun whose name the
// preview can show. Who the member is comes from the layout's viewer.
export const closingsQuery = (own: OwnMember) => queryOptions({
	queryKey: ['messages', 'closings'],
	queryFn: () => loadMailClosings(own),
});

// DAC's closing changes with a web developer's update (RLS refuses anyone else); the member's own is made the first
// time and changed after that.
const saveOwnClosing = (ownMemberId: number, own: OwnMailClosingChange) => {
	const closings = getSupabase().from('mail_closings');

	if (own.isStored) {
		return closings.update({
			body: own.body,
			is_used: own.is_used,
		}).eq('member_id', ownMemberId).throwOnError();
	}

	return closings.insert({
		member_id: ownMemberId,
		body: own.body,
		is_used: own.is_used,
	}).throwOnError();
};

// Saves what changed on "Berichten › Afsluiting": DAC's closing, the member's own, or both. Answers written from then on
// get it; an answer already written keeps the closing it went out with.
export const useSaveMailClosings = () => useSave({
	save: ({ ownMemberId, everyone, own }: MailClosingsChange) => Promise.all([
		everyone === undefined
			? undefined
			: getSupabase().from('mail_closings').update({ body: everyone }).is('member_id', null).throwOnError(),
		own && saveOwnClosing(ownMemberId, own),
	]),
	success: 'Opgeslagen',
	failure: SAVE_FAILURE,
	refresh: [['messages', 'closings']],
	// Two closings are saved side by side, so one may have saved when the other did not.
	refreshAfterFailure: true,
});
