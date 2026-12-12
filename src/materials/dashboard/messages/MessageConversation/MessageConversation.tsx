// MessageConversation is an open conversation in "Berichten", as a chat: on top what it is and where it came in, its
// subject and who it is with, and a ⋯ menu; what they sent on the left and the answers of DAC on the right, with how far
// sending got; and the field to answer, always at the bottom. "Formulieren" and "Mail" both show their conversations
// with it.

import { useState } from 'react';

import type { MessageChange, MessageTarget } from '@/data/messages/messages';
import { useSendReply } from '@/data/messages/messages';
import { openAttachment } from '@/data/messages/openAttachment';
import { classNames } from '@/lib/classNames';
import { formatDate, formatWhen } from '@/lib/formatDates';
import type { MessageTopic } from '@/lib/messages/messageTopics';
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

// A file that came with a mail. It stays in the mailbox until it is opened (openAttachment).
export type ConversationAttachment = {
	// The file's row, to open it from the mailbox.
	id: number;
	// Its name, as the link to open it.
	file_name: string;
	// What kind of file it is, as the mail gave it.
	content_type: string;
	// How large it is, shown in kilobytes beside its name.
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

export type MessageConversationProps = {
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
	// The choices of the ⋯ menu, such as "Archiveren" (buildChangeItems).
	menuItems: MenuItem[];
	// The bubbles, oldest first.
	items: ConversationItem[];
	// What an answer goes to; the field sends it itself.
	target: MessageTarget;
};

type ConversationAnswerProps = {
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
	const parts = [item.author, formatDate(item.at, 'time'), STATE_LABELS[item.state]];

	return parts.filter(Boolean).join(' · ');
};

// The field at the bottom. "Versturen" is off while nothing is typed and shows a spinner while the answer is sent; what
// is typed goes once the answer is stored, and the page then shows it as a bubble.
const ConversationAnswer = ({
	target,
	contactAddress,
}: ConversationAnswerProps) => {
	const sendReply = useSendReply();
	const [body, setBody] = useState('');

	const handleSend = () => sendReply.mutate({
		target,
		body: body.trim(),
	}, {
		onSuccess: () => setBody(''),
	});

	return (
		<div className="message-conversation-answer">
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
				disabled={body.trim() === ''}
				isPending={sendReply.isPending}
				onClick={handleSend}
			/>
		</div>
	);
};

type ConversationHeadProps = {
	// The tag at the start of the line, such as "Mail". Defaults to none.
	tag?: TagProps;
	// Its topic, as a tag on that line. Null when it has none.
	topic: MessageTopic | null;
	// Where it came in: the address of the mailbox, or "formulier op /contact".
	place: string;
	// What the ⋯ menu is called for a screen reader.
	menuLabel: string;
	// The choices of the ⋯ menu.
	menuItems: MenuItem[];
};

// The line on top: what the conversation is and where it came in, and the ⋯ menu.
const ConversationHead = ({
	tag,
	topic,
	place,
	menuLabel,
	menuItems,
}: ConversationHeadProps) => (
	<div className="message-conversation-head">
		<p className="body is-small message-conversation-place">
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
);

type ConversationAttachmentsProps = {
	// The files that came with a mail.
	items: ConversationAttachment[];
};

// The attachments of a bubble, each opening from the mailbox, with its size.
const ConversationAttachments = ({ items }: ConversationAttachmentsProps) => (
	<ul className="message-conversation-attachments">
		{items.map((attachment) => (
			<li
				key={attachment.id}
				className="message-conversation-attachment"
			>
				<Icon name="file" />
				<Interactive
					value={attachment.file_name}
					onClick={() => openAttachment(attachment)}
				/>
				<span className="body is-caption message-conversation-attachment-size">
					{SIZE_FORMAT.format(attachment.size_bytes / 1000)}
				</span>
			</li>
		))}
	</ul>
);

type ConversationBubblesProps = {
	// The bubbles, oldest first.
	items: ConversationItem[];
};

// The bubbles: what they sent on the left, the answers on the right, and the day above the first bubble of every day.
const ConversationBubbles = ({ items }: ConversationBubblesProps) => {
	const days = items.map((item) => formatWhen(item.at, 'day'));

	return (
		<ol className="message-conversation-items">
			{items.map((item, index) => (
				<li
					key={item.key}
					className={classNames('message-conversation-item', item.state !== 'received' && 'is-answer')}
				>
					{days[index] !== days[index - 1] && (
						<p className="body is-caption message-conversation-day">{days[index]}</p>
					)}
					<div className="message-conversation-bubble">
						{item.facts && item.facts.length > 0 && (
							<FactList
								items={item.facts}
								variant="strong-value"
							/>
						)}
						{item.text && <p className="body message-conversation-text">{item.text}</p>}
						{item.attachments && item.attachments.length > 0 && <ConversationAttachments items={item.attachments} />}
					</div>
					<p className="body is-caption message-conversation-meta">{formatItemMeta(item)}</p>
				</li>
			))}
		</ol>
	);
};

const MessageConversation = ({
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
}: MessageConversationProps) => (
	<Card
		variant="outline"
		ariaLabel={title}
		className="message-conversation"
	>
		<ConversationHead
			tag={tag}
			topic={topic}
			place={place}
			menuLabel={menuLabel}
			menuItems={menuItems}
		/>
		<Title
			text={title}
			size={3}
			element="h2"
		/>
		<p className="body is-small message-conversation-contact">
			{contactName ? `Met ${contactName} · ${contactAddress}` : `Met ${contactAddress}`}
		</p>

		<ConversationBubbles items={items} />

		<ConversationAnswer
			target={target}
			contactAddress={contactAddress}
		/>
	</Card>
);

export default MessageConversation;
