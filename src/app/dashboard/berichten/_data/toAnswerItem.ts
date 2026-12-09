// What: turns an answer of DAC into a bubble of a conversation: "Jij" when the signed-in member wrote it, "DAC" when
// someone else in the team did, with how far sending got.
// Why: "Formulieren" and "Mail" both show the answers in their conversations, and must show them the same way.
// Use: const item = toAnswerItem(answer, ownMemberId);

import type { ConversationItem, ConversationItemState } from '../_parts/Conversation';

// An answer as the loaders of both pages select it.
type AnswerRow = {
	id: number;
	body: string;
	// When it was written.
	created_at: string;
	// When SMTP took it; null while it waits (mail-sync sends within a minute).
	sent_at: string | null;
	// Why the mail server refused it, if it did.
	send_error: string | null;
	// Who wrote it.
	sent_by: number | null;
};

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
		author: answer.sent_by === ownMemberId ? 'Jij' : 'DAC',
		at: answer.created_at,
		text: answer.body,
		state,
	};
};
