// MessageConversation is an open conversation in "Berichten", as a chat: on top what it is and where it came in, its
// subject and who it is with, the button to archive it and a ⋯ menu, and the member who sent it when they are known;
// what they sent on the left and the answers of DAC on the right, with who wrote them, their formatting, closing and
// files, how far sending got and a way to send a refused one again; and the field to answer always at the bottom
// (MessageAnswerField). "Formulieren" and "Mail" both show their conversations with it.

import type { MessageChange, MessageTarget } from '@/data/messages/messages';
import { useResendAnswer } from '@/data/messages/messages';
import { openAttachment } from '@/data/messages/openAttachment';
import { classNames } from '@/lib/classNames';
import { formatDate, formatWhen } from '@/lib/formatDates';
import { formatFileSize } from '@/lib/formatFileSize';
import type { MessageTopic } from '@/lib/messages/messageTopics';
import Button from '@/materials/basics/Button/Button';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import Content from '@/materials/basics/Content/Content';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Title from '@/materials/basics/Title/Title';
import Card from '@/materials/components/Card/Card';
import FactList from '@/materials/components/FactList/FactList';
import type { Fact } from '@/materials/components/FactList/FactList';
import Menu from '@/materials/components/Menu/Menu';
import type { MenuItem } from '@/materials/components/Menu/Menu';
import FileList from '@/materials/dashboard/FileList/FileList';
import { TopicTag } from '@/materials/dashboard/MessageList/MessageList';
import MessageAnswerField from '@/materials/dashboard/messages/MessageAnswerField/MessageAnswerField';
import PeopleList from '@/materials/dashboard/PeopleList/PeopleList';
import type { PeopleListItem } from '@/materials/dashboard/PeopleList/PeopleList';

// A file that came with a mail or went with an answer. It stays in the mailbox until it is opened (openAttachment);
// the file of an answer that is not sent yet waits in the bucket mail-answer-files.
export type ConversationAttachment = {
	// The file's row, to open it from the mailbox.
	id: number;
	// Its name, as the link to open it.
	file_name: string;
	// What kind of file it is, as the mail gave it.
	content_type: string;
	// How large it is, shown under its name.
	size_bytes: number;
	// Where it is in the bucket while its answer is not in Sent yet; null for a file in the mailbox.
	storage_path: string | null;
};

// What a bubble is: something they sent, or an answer of DAC that waits for mail-sync, went out, or was refused by the
// mail server.
export type ConversationItemState = 'received' | 'waiting' | 'sent' | 'failed';

// One bubble of the conversation.
export type ConversationItem = {
	// Unique in the conversation.
	key: string;
	// The row of an answer, to send it again when the mail server refused it. Defaults to none: something they sent.
	answerId?: number;
	// Who wrote it, under the bubble: their name or address, "Jij", the name of someone else in the team who answered,
	// or "DAC" when that is not known.
	author: string;
	// When it came in or was written, as ISO text.
	at: string;
	// How it came in, after the time under the bubble ("via het formulier"). Defaults to none.
	via?: string;
	// What they or DAC wrote, as typed.
	text: string;
	// What DAC wrote with its bold, italic and links, shown in place of the text. Defaults to none: the text as typed.
	html?: string;
	// The closing an answer went out with, in short: its first line, and the next ones on a second line. Defaults to
	// none.
	closing?: string;
	// Something they sent sits on the left; an answer sits on the right and says how far sending got.
	state: ConversationItemState;
	// The fields of a form, above its message. Defaults to none.
	facts?: Fact[];
	// The files that came with a mail or went with an answer. Defaults to none.
	attachments?: ConversationAttachment[];
};

export type MessageConversationProps = {
	// Its topic, as a tag at the start of the line on top. Null when it has none.
	topic: MessageTopic | null;
	// Where it came in: "Formulier op /contact", or "Mail op" and the address of the mailbox.
	place: string;
	// When it was put in the archive, as ISO text: the line on top then ends in "gearchiveerd op" and the day. Defaults
	// to none: it is in the inbox.
	archivedAt?: string;
	// The subject: the title, and the card's name for a screen reader.
	title: string;
	// The name of who it is with, before their address under the subject. Defaults to none: only the address.
	contactName?: string;
	// The address of who it is with, where an answer goes.
	contactAddress: string;
	// The address of the mailbox an answer goes out from: the conversation's, or contact@ for a form.
	mailboxAddress: string;
	// The member who sent it, under the address: their face, name, since when they are a member, and the way to their
	// dossier. Defaults to none.
	member?: PeopleListItem;
	// The button beside the head, "Archiveren" or "Terug naar de inbox" (buildConversationActions). Defaults to none.
	action?: ButtonProps;
	// What the ⋯ menu is called for a screen reader.
	menuLabel: string;
	// The choices of the ⋯ menu, such as "Markeren als ongelezen" (buildConversationActions).
	menuItems: MenuItem[];
	// The bubbles, oldest first.
	items: ConversationItem[];
	// What an answer goes to; the field sends it itself.
	target: MessageTarget;
};

// What an answer's line under the bubble says about it.
const STATE_LABELS: Record<ConversationItemState, string> = {
	received: '',
	waiting: 'Wordt verstuurd',
	sent: 'Verstuurd',
	failed: 'Niet verstuurd',
};

// The button beside the head and the items of the ⋯ menu, as buildConversationActions makes them.
export type ConversationActions = {
	action?: ButtonProps;
	menuItems: MenuItem[];
};

// The button and the ⋯ menu that a form and a mail conversation share: "Archiveren" (or "Terug naar de inbox" in the
// archive) as a button beside the head, and "Markeren als ongelezen" in the ⋯ menu. A phone has no room for the button,
// so there both are in the ⋯ menu. The page saves the change on its own rows and adds its own items after these.
export const buildConversationActions = (
	isArchived: boolean,
	isPhone: boolean,
	onChange: (change: MessageChange) => void,
): ConversationActions => {
	const unreadItem: MenuItem = {
		label: 'Markeren als ongelezen',
		icon: 'mail',
		onClick: () => onChange('unread'),
	};
	const archiveChange: MessageChange = isArchived ? 'unarchive' : 'archive';
	const archiveLabel = isArchived ? 'Terug naar de inbox' : 'Archiveren';
	const archiveIcon: IconName = isArchived ? 'arrow-left' : 'archive';

	if (isPhone) {
		return {
			menuItems: [
				unreadItem,
				{
					label: archiveLabel,
					icon: archiveIcon,
					onClick: () => onChange(archiveChange),
				},
			],
		};
	}

	return {
		action: {
			value: archiveLabel,
			icon: archiveIcon,
			iconPosition: 'start',
			variant: 'secondary',
			onClick: () => onChange(archiveChange),
		},
		menuItems: [unreadItem],
	};
};

// The line under a bubble: who wrote it and when, how it came in, and for an answer how far sending got.
const formatItemMeta = (item: ConversationItem): string => {
	const parts = [item.author, formatDate(item.at, 'time'), item.via, STATE_LABELS[item.state]];

	return parts.filter(Boolean).join(' · ');
};

type ConversationHeadProps = {
	// Its topic, as a tag at the start of the line. Null when it has none.
	topic: MessageTopic | null;
	// Where it came in, and when it went into the archive.
	place: string;
	// The button beside the line, such as "Archiveren". Defaults to none.
	action?: ButtonProps;
	// What the ⋯ menu is called for a screen reader.
	menuLabel: string;
	// The choices of the ⋯ menu.
	menuItems: MenuItem[];
};

// The line on top: what the conversation is about and where it came in, then the button and the ⋯ menu.
const ConversationHead = ({
	topic,
	place,
	action,
	menuLabel,
	menuItems,
}: ConversationHeadProps) => (
	<div className="message-conversation-head">
		<p className="body is-small message-conversation-place">
			{topic && <TopicTag topic={topic} />}
			<span>{place}</span>
		</p>
		{action && <Button {...action} />}
		<Menu
			triggerLabel={menuLabel}
			items={menuItems}
		/>
	</div>
);

type ConversationResendProps = {
	// The row of the refused answer.
	answerId: number;
};

// "Opnieuw versturen" after the line of an answer the mail server refused. Once that is saved the conversation loads
// again and the line says "Wordt verstuurd", until mail-sync has sent it, within a minute.
const ConversationResend = ({ answerId }: ConversationResendProps) => {
	const resendAnswer = useResendAnswer();

	return (
		<Button
			value="Opnieuw versturen"
			variant="text"
			isPending={resendAnswer.isPending}
			onClick={() => resendAnswer.mutate(answerId)}
		/>
	);
};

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
						{item.html && (
							<Content
								value={item.html}
								size="standard"
							/>
						)}
						{!item.html && item.text && <p className="body message-conversation-text">{item.text}</p>}
						{item.closing && <p className="body is-caption message-conversation-closing">{item.closing}</p>}
						{item.attachments && item.attachments.length > 0 && (
							<FileList
								items={item.attachments.map((attachment) => ({
									key: String(attachment.id),
									name: attachment.file_name,
									sub: formatFileSize(attachment.size_bytes),
									onOpen: () => openAttachment(attachment),
								}))}
							/>
						)}
					</div>
					<p className={classNames('body is-caption message-conversation-meta', item.state === 'failed' && 'is-failed')}>
						{formatItemMeta(item)}
						{item.state === 'failed' && item.answerId !== undefined && <ConversationResend answerId={item.answerId} />}
					</p>
				</li>
			))}
		</ol>
	);
};

const MessageConversation = ({
	topic,
	place,
	archivedAt,
	title,
	contactName,
	contactAddress,
	mailboxAddress,
	member,
	action,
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
			topic={topic}
			place={archivedAt ? `${place} · gearchiveerd op ${formatDate(archivedAt, 'shortDay')}` : place}
			action={action}
			menuLabel={menuLabel}
			menuItems={menuItems}
		/>
		<Title
			text={title}
			size={3}
			element="h2"
		/>
		<p className="body is-small message-conversation-contact">
			{contactName ? `${contactName} · ${contactAddress}` : contactAddress}
		</p>
		{member && <PeopleList items={[member]} />}

		<ConversationBubbles items={items} />

		<MessageAnswerField
			target={target}
			contactAddress={contactAddress}
			contactName={contactName}
			mailboxAddress={mailboxAddress}
		/>
	</Card>
);

export default MessageConversation;
