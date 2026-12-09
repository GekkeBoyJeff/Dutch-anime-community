'use client';

// 'use client' makes this part also run in the browser: it keeps the answer being typed in state and sends it.

import { useState } from 'react';

import { classNames } from '@/lib/classNames';
import { formatWhen } from '@/lib/formatWhen';
import type { MessageTopic } from '@/lib/messageTopics';
import Button from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Tag from '@/materials/basics/Tag/Tag';
import type { TagProps } from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import Card from '@/materials/components/Card/Card';
import FactList from '@/materials/components/FactList/FactList';
import type { Fact } from '@/materials/components/FactList/FactList';
import Menu from '@/materials/components/Menu/Menu';
import type { MenuItem } from '@/materials/components/Menu/Menu';
import { TopicTag } from '@/materials/dashboard/MessageList/MessageList';
import TextArea from '@/materials/forms/TextArea/TextArea';

import { openAttachment } from '../_data/openAttachment';
import type { MessageChange } from '../_data/useChangeMessage';
import { useSendReply } from '../_data/useSendReply';

// An open conversation in "Berichten", as a chat: on top what it is and where it came in, its subject and who it is
// with, and a ⋯ menu; what they sent on the left and the answers of DAC on the right, with how far sending got; and the
// field to answer, always at the bottom. "Formulieren" and "Mail" both show their conversations with it.

// What an answer, unread or the archive is for: a form, or a mail conversation.
export type MessageTarget = {
	kind: 'form' | 'conversation';
	id: number;
};

// A file that came with a mail. It stays in the mailbox until it is opened (openAttachment).
export type ConversationAttachment = {
	id: number;
	file_name: string;
	content_type: string;
	size_bytes: number;
};

// What a bubble is: something they sent, or an answer of DAC that waits for mail-sync, went out, or was refused by the
// mail server.
export type ConversationItemState = 'received' | 'waiting' | 'sent' | 'failed';

// One bubble of the conversation.
export type ConversationItem = {
	// Unique in the conversation.
	key: string;
	// Who wrote it, under the bubble: their name or address, "Jij", or "DAC" for an answer of someone else in the team.
	author: string;
	// When it came in or was written, as ISO text.
	at: string;
	// What they or DAC wrote, as typed.
	text: string;
	// Something they sent sits on the left; an answer sits on the right and says how far sending got.
	state: ConversationItemState;
	// The fields of a form, above its message. Defaults to none.
	facts?: Fact[];
	// The files that came with a mail. Defaults to none.
	attachments?: ConversationAttachment[];
};

type ConversationProps = {
	// The tag at the start of the line on top, such as "Mail". Defaults to none.
	tag?: TagProps;
	// Its topic, as a tag on that line. Null when it has none.
	topic: MessageTopic | null;
	// Where it came in: the address of the mailbox, or "formulier op /contact".
	place: string;
	// The subject: the title, and the card's name for a screen reader.
	title: string;
	// The name of who it is with, before their address under the subject. Defaults to none: only the address.
	contactName?: string;
	// The address of who it is with, where an answer goes.
	contactAddress: string;
	// What the ⋯ menu is called for a screen reader.
	menuLabel: string;
	// What the ⋯ menu holds.
	menuItems: MenuItem[];
	// The bubbles, oldest first.
	items: ConversationItem[];
	// What an answer goes to; the field sends it itself.
	target: MessageTarget;
};

type AnswerFieldProps = {
	// What the answer goes to.
	target: MessageTarget;
	// The address it goes to, for a screen reader.
	contactAddress: string;
};

// What an answer's line under the bubble says about it.
const STATE_LABELS: Record<ConversationItemState, string> = {
	received: '',
	waiting: 'Wordt verstuurd',
	sent: 'Verstuurd',
	failed: 'Niet verstuurd',
};

// "3:26", as the list writes it.
const TIME_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	hour: 'numeric',
	minute: '2-digit',
});

const SIZE_FORMAT = new Intl.NumberFormat('nl-NL', {
	style: 'unit',
	unit: 'kilobyte',
	maximumFractionDigits: 0,
});

// The items of the ⋯ menu that a form and a mail conversation share: unread again, and into the archive or back to the
// inbox. The page saves the change on its own rows.
export const buildChangeItems = (isArchived: boolean, onChange: (change: MessageChange) => void): MenuItem[] => {
	const unreadItem: MenuItem = {
		label: 'Markeren als ongelezen',
		icon: 'mail',
		onClick: () => onChange('unread'),
	};

	if (isArchived) {
		return [
			unreadItem,
			{
				label: 'Terug naar de inbox',
				icon: 'arrow-left',
				onClick: () => onChange('unarchive'),
			},
		];
	}

	return [
		unreadItem,
		{
			label: 'Archiveren',
			icon: 'archive',
			onClick: () => onChange('archive'),
		},
	];
};

// The line under a bubble: who wrote it and when, and for an answer how far sending got.
const formatItemMeta = (item: ConversationItem): string => {
	const parts = [item.author, TIME_FORMAT.format(new Date(item.at)), STATE_LABELS[item.state]];

	return parts.filter(Boolean).join(' · ');
};

// The field at the bottom. "Versturen" is off while the answer is sent or nothing is typed; what is typed goes once the
// answer is stored, and the page then shows it as a bubble.
const AnswerField = ({
	target,
	contactAddress,
}: AnswerFieldProps) => {
	const sendReply = useSendReply();
	const [body, setBody] = useState('');

	const handleSend = () => sendReply.mutate({
		target,
		body: body.trim(),
	}, {
		onSuccess: () => setBody(''),
	});

	return (
		<div className="messages-conversation-answer">
			<TextArea
				size="small"
				rows={2}
				placeholder="Schrijf een antwoord"
				aria-label={`Antwoord aan ${contactAddress}`}
				value={body}
				onChange={(change) => setBody(change.target.value)}
			/>
			<Button
				value="Versturen"
				icon="send"
				disabled={sendReply.isPending || body.trim() === ''}
				onClick={handleSend}
			/>
		</div>
	);
};

// The page stores an answer (reply_to_message); the Edge Function mail-sync then sends it over SMTP.
const Conversation = ({
	tag,
	topic,
	place,
	title,
	contactName,
	contactAddress,
	menuLabel,
	menuItems,
	items,
	target,
}: ConversationProps) => {
	// The day of each bubble: a line with it shows above the first bubble of every day.
	const days = items.map((item) => formatWhen(item.at, false));

	return (
		<Card
			variant="outline"
			ariaLabel={title}
			className="messages-conversation"
		>
			<div className="messages-conversation-head">
				<p className="body is-small messages-conversation-place">
					{tag && (
						<Tag
							value={tag.value}
							icon={tag.icon}
							tone={tag.tone}
						/>
					)}
					{topic && <TopicTag topic={topic} />}
					<span>{place}</span>
				</p>
				<Menu
					triggerLabel={menuLabel}
					items={menuItems}
				/>
			</div>
			<Title
				text={title}
				size={3}
				element="h2"
			/>
			<p className="body is-small messages-conversation-contact">
				{contactName ? `Met ${contactName} · ${contactAddress}` : `Met ${contactAddress}`}
			</p>

			<ol className="messages-conversation-items">
				{items.map((item, index) => (
					<li
						key={item.key}
						className={classNames('messages-conversation-item', item.state !== 'received' && 'is-answer')}
					>
						{days[index] !== days[index - 1] && (
							<p className="body is-caption messages-conversation-day">{days[index]}</p>
						)}
						<div className="messages-conversation-bubble">
							{item.facts && item.facts.length > 0 && (
								<FactList
									items={item.facts}
									variant="strong-value"
								/>
							)}
							{item.text && <p className="body messages-conversation-text">{item.text}</p>}
							{item.attachments && item.attachments.length > 0 && (
								<ul className="messages-conversation-files">
									{item.attachments.map((attachment) => (
										<li
											key={attachment.id}
											className="messages-conversation-file"
										>
											<Icon name="file" />
											<Interactive
												value={attachment.file_name}
												onClick={() => openAttachment(attachment)}
											/>
											<span className="body is-caption messages-conversation-file-size">
												{SIZE_FORMAT.format(attachment.size_bytes / 1000)}
											</span>
										</li>
									))}
								</ul>
							)}
						</div>
						<p className="body is-caption messages-conversation-meta">{formatItemMeta(item)}</p>
					</li>
				))}
			</ol>

			<AnswerField
				target={target}
				contactAddress={contactAddress}
			/>
		</Card>
	);
};

export default Conversation;
