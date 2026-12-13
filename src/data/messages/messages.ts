// What "Formulieren" and "Mail" both do with an open form or conversation: answering it, sending a refused answer
// again, putting it in the archive or back, marking it unread, and showing an answer as a bubble. Whoever may read the
// form or conversation may do this (RLS on form_messages, mail_conversations and mail_messages; reply_to_message() and
// resend_answer() check the same).

import type { QueryData } from '@supabase/supabase-js';

import { getSupabase } from '@/data/supabase';
import { useSave } from '@/data/useSave';
import type { ConversationItem, ConversationItemState } from '@/materials/dashboard/messages/MessageConversation/MessageConversation';

// What a menu item does.
export type MessageChange = 'archive' | 'unarchive' | 'unread';

// What an answer, unread or the archive is for: a form, or a mail conversation.
export type MessageTarget = {
	kind: 'form' | 'conversation';
	id: number;
};

// The change, the form or conversation it is for, and its subject, which the toast after archiving names.
type MessageChangeRequest = {
	change: MessageChange;
	target: MessageTarget;
	title: string;
};

// An answer as the field sends it.
type NewReply = {
	target: MessageTarget;
	body: string;
};

// The columns an answer needs; both loaders nest them under mail_messages.
export const ANSWER_COLUMNS = 'id, body, created_at, sent_at, send_error, sent_by';

const selectAnswers = () => getSupabase().from('mail_messages').select(ANSWER_COLUMNS);

// An answer as both loaders select it.
type AnswerRow = QueryData<ReturnType<typeof selectAnswers>>[number];

// What the toast says once a change other than archiving is saved, and when a change was not saved.
const DONE_TEXTS: Record<'unarchive' | 'unread', string> = {
	unarchive: 'Terug in de inbox.',
	unread: 'Staat weer als ongelezen.',
};
const CHANGE_FAILURE = 'Dat lukte niet. Probeer het opnieuw.';

// An answer of DAC as a bubble: "Jij" when the signed-in member wrote it, "DAC" when someone else in the team did,
// with how far sending got.
export const toAnswerItem = (answer: AnswerRow, ownMemberId: number): ConversationItem => {
	let state: ConversationItemState = 'waiting';

	if (answer.sent_at) {
		state = 'sent';
	}

	if (answer.send_error) {
		state = 'failed';
	}

	return {
		key: `answer-${answer.id}`,
		answerId: answer.id,
		author: answer.sent_by === ownMemberId ? 'Jij' : 'DAC',
		at: answer.created_at,
		text: answer.body,
		state,
	};
};

// A form keeps both on its own row. A conversation is in the archive on its own row, and unread while a mail that came
// in to it is.
const saveChange = ({ change, target }: MessageChangeRequest) => {
	const supabase = getSupabase();
	const archivedAt = change === 'archive' ? new Date().toISOString() : null;

	if (target.kind === 'form' && change === 'unread') {
		return supabase.from('form_messages').update({ read_at: null }).eq('id', target.id).throwOnError();
	}

	if (target.kind === 'form') {
		return supabase.from('form_messages').update({ archived_at: archivedAt }).eq('id', target.id).throwOnError();
	}

	if (change === 'unread') {
		return supabase.from('mail_messages').update({ read_at: null }).eq('conversation_id', target.id).eq('direction', 'in').throwOnError();
	}

	return supabase.from('mail_conversations').update({ archived_at: archivedAt }).eq('id', target.id).throwOnError();
};

// Puts a form or conversation in the archive, takes it back to the inbox, or marks it unread again: "Archiveren" or
// "Terug naar de inbox" beside the head of an open form or conversation, and its ⋯ menu. The toast after archiving
// names the subject and has "Ongedaan maken", which takes it back to the inbox.
export const useChangeMessage = () => {
	const undoArchive = useSave({
		save: saveChange,
		success: DONE_TEXTS.unarchive,
		failure: CHANGE_FAILURE,
		refresh: [['messages']],
	});

	return useSave({
		save: saveChange,
		success: (request) => {
			if (request.change !== 'archive') {
				return DONE_TEXTS[request.change];
			}

			return {
				title: `Gearchiveerd: ${request.title}`,
				onUndo: () => undoArchive.mutate({
					...request,
					change: 'unarchive',
				}),
			};
		},
		failure: CHANGE_FAILURE,
		refresh: [['messages']],
	});
};

// Stores an answer through reply_to_message(): the answer field at the bottom of every open conversation. The database
// puts it in its conversation, from the conversation's mailbox (a form's from contact@), and marks what it answers read;
// the Edge Function mail-sync then sends it over SMTP within a minute. The bubble that says "Wordt verstuurd" is the
// only sign it worked.
export const useSendReply = () => useSave({
	save: ({ target, body }: NewReply) => getSupabase().rpc('reply_to_message', target.kind === 'form'
		? {
			form_message_id: target.id,
			body,
		}
		: {
			conversation_id: target.id,
			body,
		}).throwOnError(),
	failure: 'Niet verstuurd. Probeer het opnieuw.',
	refresh: [['messages']],
});

// Sends an answer the mail server refused again: "Opnieuw versturen" under its bubble. resend_answer() clears its error,
// so mail-sync sends the same mail within a minute, under the same Message-ID and date; the bubble then says "Wordt
// verstuurd" again, the only sign it worked.
export const useResendAnswer = () => useSave({
	save: (answerId: number) => getSupabase().rpc('resend_answer', { answer_id: answerId }).throwOnError(),
	failure: 'Opnieuw versturen lukte niet. Probeer het opnieuw.',
	refresh: [['messages']],
});
