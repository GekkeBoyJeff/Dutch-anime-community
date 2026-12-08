'use client';

// 'use client' makes this component also run in the browser: it keeps the answer being typed in state.

import { useState } from 'react';

import { formatWhen } from '@/lib/formatWhen';
import Button from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import Link from '@/materials/basics/Link/Link';
import TextArea from '@/materials/forms/TextArea/TextArea';

// Under an open message in "Berichten": the answers DAC already sent from contact@, and after "Beantwoorden" the box
// to write one, with who it goes to and from which address. The page sends the answer (useSendReply).

// An answer from contact@ that was already written.
export type MailReply = {
	id: number;
	body: string;
	// When the Oyabun wrote it.
	created_at: string;
	// When SMTP took it; null while it waits (mail-sync sends within a minute).
	sent_at: string | null;
	// Why it could not be sent, if it could not.
	send_error: string | null;
};

// The one address DAC writes from: DAC has one mailbox, so every answer goes out from it.
export const DAC_ADDRESS = 'contact@dutchanimecommunity.nl';

// A link beside "Versturen", such as "Toevoegen aan de staff" for "Help mee".
type ReplyAction = {
	value: string;
	url: string;
};

type ReplyBoxProps = {
	// Who the answer goes to.
	to: string;
	// The answers already written to this message, oldest first.
	items: MailReply[];
	// Whether the box to write an answer is open (after "Beantwoorden").
	isOpen: boolean;
	// A link beside "Versturen". Defaults to none.
	action?: ReplyAction;
	// Whether the answer is being sent: "Versturen" is off then.
	isPending: boolean;
	// Called by "Versturen" with the answer; the page sends it and closes the box once it is sent.
	onSend: (body: string) => void;
};

type ReplyFormProps = {
	// Who the answer goes to.
	to: string;
	// A link beside "Versturen". Defaults to none.
	action?: ReplyAction;
	// Whether the answer is being sent: "Versturen" is off then.
	isPending: boolean;
	// Called by "Versturen" with the answer.
	onSend: (body: string) => void;
};

// What an answer's state says under it.
const formatAnswerState = (answer: MailReply): string => {
	if (answer.send_error) {
		return 'Niet verstuurd';
	}

	if (!answer.sent_at) {
		return 'Wordt verstuurd';
	}

	return `Verstuurd ${formatWhen(answer.sent_at).toLowerCase()}`;
};

// The box to write an answer. It only exists while it is open, so what is typed goes once the answer is sent and the
// box closes.
const ReplyForm = ({
	to,
	action,
	isPending,
	onSend,
}: ReplyFormProps) => {
	const [body, setBody] = useState('');

	return (
		<div className="messages-inbox-reply">
			<p className="body is-caption messages-inbox-answer-head">
				<Icon name="reply" />
				{`Aan ${to} · van ${DAC_ADDRESS}`}
			</p>
			<TextArea
				size="small"
				rows={5}
				aria-label={`Antwoord aan ${to}`}
				value={body}
				onChange={(change) => setBody(change.target.value)}
				autoFocus
			/>
			<div className="messages-inbox-reply-actions">
				<Button
					value="Versturen"
					icon="send"
					size="small"
					disabled={isPending || body.trim() === ''}
					onClick={() => onSend(body.trim())}
				/>
				{action && (
					<Link
						value={action.value}
						url={action.url}
					/>
				)}
			</div>
		</div>
	);
};

// The page stores the answer (reply_to_message); the Edge Function mail-sync then sends it over SMTP.
const ReplyBox = ({
	to,
	items,
	isOpen,
	action,
	isPending,
	onSend,
}: ReplyBoxProps) => (
	<>
		{items.map((answer) => (
			<div
				key={answer.id}
				className="messages-inbox-answer"
			>
				<p className="body is-caption messages-inbox-answer-head">
					<Icon name="reply" />
					{`Jouw antwoord vanaf ${DAC_ADDRESS} · ${formatAnswerState(answer)}`}
				</p>
				<p className="body messages-inbox-text">{answer.body}</p>
			</div>
		))}

		{isOpen && (
			<ReplyForm
				to={to}
				action={action}
				isPending={isPending}
				onSend={onSend}
			/>
		)}
	</>
);

export default ReplyBox;
