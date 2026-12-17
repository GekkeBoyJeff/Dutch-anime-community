// MessageConversation is an open conversation in "Berichten", as a chat: on top what it is and where it came in, its
// subject and who it is with, whose name shows who that is, the button to archive it and a ⋯ menu; under it the chat,
// which opens at its newest message, with what they sent on the left (a mail with HTML as its sender made it, MailHtml)
// and the answers of DAC on the right, with who wrote them, their formatting and files, how far sending got and a way to
// send a refused one again; and the field to answer always at the bottom (MessageAnswerField). Below the desktop width
// it is a page of its own, with the way back to the list above it. "Formulieren" and "Mail" both show their
// conversations with it.

import { useState } from 'react';

import type { MessageChange, MessageTarget } from '@/data/messages/messages';
import { useResendAnswer } from '@/data/messages/messages';
import { openAttachment } from '@/data/messages/openAttachment';
import { PHONE_QUERY } from '@/design-system/breakpoints.mjs';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { classNames } from '@/lib/classNames';
import { formatDate, formatWhen } from '@/lib/formatDates';
import { formatFileSize } from '@/lib/formatFileSize';
import type { MessageTopic } from '@/lib/messages/messageTopics';
import Avatar from '@/materials/basics/Avatar/Avatar';
import type { AvatarProps } from '@/materials/basics/Avatar/Avatar';
import Button from '@/materials/basics/Button/Button';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import Content from '@/materials/basics/Content/Content';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Title from '@/materials/basics/Title/Title';
import FactList from '@/materials/components/FactList/FactList';
import type { Fact } from '@/materials/components/FactList/FactList';
import Menu from '@/materials/components/Menu/Menu';
import type { MenuItem } from '@/materials/components/Menu/Menu';
import Popover from '@/materials/components/Popover/Popover';
import type { SectionHeadLink } from '@/materials/components/SectionHead/SectionHead';
import FileList from '@/materials/dashboard/FileList/FileList';
import { TopicTag } from '@/materials/dashboard/MessageList/MessageList';
import MailHtml from '@/materials/dashboard/messages/MailHtml/MailHtml';
import type { MailHtmlProps } from '@/materials/dashboard/messages/MailHtml/MailHtml';
import MessageAnswerField from '@/materials/dashboard/messages/MessageAnswerField/MessageAnswerField';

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
	// The Content-ID the HTML of its mail points at to show it in the text (cid:); null for a file without one.
	content_id: string | null;
};

// How far sending an answer of DAC got: it waits for mail-sync, went out, or was refused by the mail server; once out, a
// server further on may report that it could not deliver it yet, or at all.
type ConversationAnswerState = 'waiting' | 'sent' | 'failed' | 'delayed' | 'undelivered';

// What a bubble is: something they sent, or an answer of DAC and how far sending it got.
export type ConversationItemState = 'received' | ConversationAnswerState;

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
	// A mail that came in with HTML, shown as its sender made it in place of the text. Defaults to none: the text as
	// typed.
	mailHtml?: MailHtmlProps;
	// Something they sent sits on the left; an answer sits on the right and says how far sending got.
	state: ConversationItemState;
	// Why an answer was not delivered yet or at all, as the mail server said it, after its state. Defaults to none.
	stateReason?: string;
	// The fields of a form, above its message. Defaults to none.
	facts?: Fact[];
	// The files that came with a mail or went with an answer. Defaults to none.
	attachments?: ConversationAttachment[];
};

// The member whose site account has the mail address of who it is with.
export type ConversationMember = {
	// Their name in Leden, the heading of what the click on the name shows.
	name: string;
	// Their face. Defaults to none: the letters of their name.
	avatar?: AvatarProps;
	// Their dossier in Leden, for "Bekijk in Leden".
	url: string;
	// Their Discord handle, without "@".
	handle: string;
	// Since when they are a member, as ISO text.
	memberSince: string;
	// How often their card was scanned at the stand.
	standVisits: number;
};

export type MessageConversationProps = {
	// The way back to the list below the desktop width: its words ("Formulieren") and the list's address.
	back: SectionHeadLink;
	// Its topic, as a tag at the start of the line on top. Null when it has none.
	topic: MessageTopic | null;
	// Where it came in: "Formulier op /contact", or "Mail op" and the address of the mailbox.
	place: string;
	// When it was put in the archive, as ISO text: the line on top then ends in "gearchiveerd op" and the day. Defaults
	// to none: it is in the inbox.
	archivedAt?: string;
	// The subject: the title, and the conversation's name for a screen reader.
	title: string;
	// The name of who it is with, before their address under the subject. Defaults to none: only the address.
	contactName?: string;
	// The address of who it is with, where an answer goes.
	contactAddress: string;
	// The address of the mailbox a mail is answered from, which the answer field names. Defaults to none: a form, which
	// is always answered from contact@.
	mailboxAddress?: string;
	// The member whose site account has the address of who it is with: their face stands before the name under the
	// subject, and a click on the name shows them. Defaults to none: no member has the address, which the click says.
	member?: ConversationMember;
	// How many conversations with the same address began before this one, which the click on the name shows when no
	// member has it.
	earlierContactCount: number;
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

// What the line under an answer says about how far sending got.
const STATE_LABELS: Record<ConversationAnswerState, string> = {
	waiting: 'Wordt verstuurd',
	sent: 'Verstuurd',
	failed: 'Niet verstuurd',
	delayed: 'Vertraagd',
	undelivered: 'Niet bezorgd',
};

// The icon before it: a clock while it waits, two ticks once it went out, a warning while its delivery is delayed, an
// error when it was refused or could not be delivered.
const STATE_ICONS: Record<ConversationAnswerState, IconName> = {
	waiting: 'clock',
	sent: 'check-check',
	failed: 'error',
	delayed: 'warning',
	undelivered: 'error',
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
			variant: 'outline',
			onClick: () => onChange(archiveChange),
		},
		menuItems: [unreadItem],
	};
};

// The line under a bubble before how far sending got: who wrote it and when, and how it came in. An answer's line goes
// on with its status, so it ends in a dot.
const formatItemMeta = (item: ConversationItem): string => {
	const meta = [item.author, formatDate(item.at, 'time'), item.via].filter(Boolean).join(' · ');

	return item.state === 'received' ? meta : `${meta} ·`;
};

// What the click on the name of who it is with shows about them: of a member their Discord name, since when they are a
// member and how often they came by the stand; of anyone else that they are not a member, and how often they were in
// touch before.
const buildContactFacts = (member: ConversationMember | undefined, earlierContactCount: number): Fact[] => {
	if (member) {
		return [
			{
				label: 'Discord',
				value: `@${member.handle}`,
			},
			{
				label: 'Lid sinds',
				value: formatDate(member.memberSince, 'monthWithYear'),
			},
			{
				label: 'Bij de stand',
				value: `${member.standVisits} keer`,
			},
		];
	}

	return [
		{
			label: 'Lid',
			value: 'Nee',
		},
		{
			label: 'Eerder contact',
			value: earlierContactCount === 0 ? 'Dit is het eerste' : `${earlierContactCount} keer`,
		},
	];
};

type ConversationContactProps = {
	// The name they gave, or their address when they gave none.
	name: string;
	// Their address, after the name; undefined when the name is the address.
	address?: string;
	// The member who has their address. Defaults to none.
	member?: ConversationMember;
	// How many conversations with their address began before this one.
	earlierContactCount: number;
};

// Who it is with, under the subject: their face and name, then their address. The name is a button that shows who it
// is under it, on a phone in a sheet from the bottom: the member who has their mail address, with the way to their
// dossier, or that no member has it.
const ConversationContact = ({
	name,
	address,
	member,
	earlierContactCount,
}: ConversationContactProps) => {
	const [isContactOpen, setIsContactOpen] = useState(false);
	const title = member?.name ?? name;

	return (
		<p className="body is-small message-conversation-contact">
			<Popover
				open={isContactOpen}
				onOpenChange={setIsContactOpen}
				trigger={(
					<Interactive
						className="message-conversation-contact-button"
						ariaLabel={`Wie is ${name}`}
						ariaExpanded={isContactOpen}
					>
						<Avatar
							src={member?.avatar?.src}
							name={name}
							size={24}
						/>
						<span className="message-conversation-name">{name}</span>
						<Icon name="chevron-down" />
					</Interactive>
				)}
				title={title}
				text={address ?? name}
				avatar={{
					src: member?.avatar?.src,
					name: title,
				}}
				className="message-conversation-contact-panel"
			>
				<FactList
					items={buildContactFacts(member, earlierContactCount)}
					variant="end-value"
				/>
				<p className="body is-caption message-conversation-contact-note">{member ? 'Gevonden via dit mailadres' : 'Geen lid gevonden met dit mailadres'}</p>
				{member && (
					<Button
						value="Bekijk in Leden"
						icon="user"
						variant="outline"
						size="small"
						url={member.url}
						isWide
					/>
				)}
			</Popover>
			{address && <span>· {address}</span>}
		</p>
	);
};

type ConversationHeadProps = {
	// Its topic, as a tag at the start of the line on top. Null when it has none.
	topic: MessageTopic | null;
	// Where it came in, and when it went into the archive.
	place: string;
	// The subject.
	title: string;
	// The name of who it is with, or their address when they gave none.
	name: string;
	// Their address, after the name; undefined when the name is the address.
	address?: string;
	// The member who has their address, whom a click on the name shows. Defaults to none.
	member?: ConversationMember;
	// How many conversations with their address began before this one.
	earlierContactCount: number;
	// The button beside the head, such as "Archiveren". Defaults to none.
	action?: ButtonProps;
	// What the ⋯ menu is called for a screen reader.
	menuLabel: string;
	// The choices of the ⋯ menu. Defaults to none: on a phone the menu stands beside the way back instead.
	menuItems?: MenuItem[];
};

// The head: what the conversation is about and where it came in, its subject and who it is with, and on the right the
// button and the ⋯ menu.
const ConversationHead = ({
	topic,
	place,
	title,
	name,
	address,
	member,
	earlierContactCount,
	action,
	menuLabel,
	menuItems,
}: ConversationHeadProps) => (
	<div className="message-conversation-head">
		<div className="message-conversation-heading">
			<p className="body is-small message-conversation-place">
				{topic && <TopicTag topic={topic} />}
				<span>{place}</span>
			</p>
			<Title
				text={title}
				size={3}
				element="h2"
			/>
			<ConversationContact
				name={name}
				address={address}
				member={member}
				earlierContactCount={earlierContactCount}
			/>
		</div>
		{action && <Button {...action} />}
		{menuItems && (
			<Menu
				triggerLabel={menuLabel}
				items={menuItems}
			/>
		)}
	</div>
);

type ConversationResendProps = {
	// The row of the refused answer.
	answerId: number;
};

// "Opnieuw versturen" after the line of an answer the mail server refused. Once that is saved the conversation loads
// again and the line says "Wordt verstuurd", until mail-sync has sent it: within seconds, or at the next minute when a
// run is still busy with its mailbox.
const ConversationResend = ({ answerId }: ConversationResendProps) => {
	const resendAnswer = useResendAnswer();

	return (
		<Button
			value="Opnieuw versturen"
			icon="rotate"
			variant="secondary"
			isPending={resendAnswer.isPending}
			onClick={() => resendAnswer.mutate(answerId)}
		/>
	);
};

type ConversationBubblesProps = {
	// The bubbles, oldest first.
	items: ConversationItem[];
};

// The bubbles: what they sent on the left, the answers on the right in the dark, and the day above the first bubble of
// every day.
const ConversationBubbles = ({ items }: ConversationBubblesProps) => {
	const days = items.map((item) => formatWhen(item.at, 'longDay'));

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
					<div
						className={classNames('message-conversation-bubble', (item.state === 'failed' || item.state === 'undelivered') && 'is-failed')}
						data-colorset={item.state === 'received' ? undefined : 'dark'}
					>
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
						{item.mailHtml && (
							<MailHtml
								mailId={item.mailHtml.mailId}
								html={item.mailHtml.html}
								pictures={item.mailHtml.pictures}
							/>
						)}
						{!item.html && !item.mailHtml && item.text && <p className="body message-conversation-text">{item.text}</p>}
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
					<p className="body is-caption message-conversation-meta">
						{formatItemMeta(item)}
						{item.state !== 'received' && (
							<span className={classNames('message-conversation-status', `is-${item.state}`)}>
								<Icon name={STATE_ICONS[item.state]} />
								{STATE_LABELS[item.state]}
							</span>
						)}
						{item.stateReason && <span className="message-conversation-reason">{item.stateReason}</span>}
						{item.state === 'failed' && item.answerId !== undefined && <ConversationResend answerId={item.answerId} />}
					</p>
				</li>
			))}
		</ol>
	);
};

// The chat lays out from its end (column-reverse), so it opens at the newest message, right above the field, and a new
// answer appears there; older ones scroll up. On a phone the ⋯ menu stands at the right of the way back, where the
// button beside the head would not fit.
const MessageConversation = ({
	back,
	topic,
	place,
	archivedAt,
	title,
	contactName,
	contactAddress,
	mailboxAddress,
	member,
	earlierContactCount,
	action,
	menuLabel,
	menuItems,
	items,
	target,
}: MessageConversationProps) => {
	const isPhone = useMediaQuery(PHONE_QUERY);

	return (
		<article
			className="message-conversation"
			aria-label={title}
		>
			<div className="message-conversation-back">
				<Button
					value={back.value}
					url={back.url}
					icon="arrow-left"
					variant="outline"
				/>
				{isPhone && (
					<Menu
						triggerLabel={menuLabel}
						items={menuItems}
					/>
				)}
			</div>
			<div className="message-conversation-box">
				<ConversationHead
					topic={topic}
					place={archivedAt ? `${place} · gearchiveerd op ${formatDate(archivedAt, 'shortDay')}` : place}
					title={title}
					name={contactName ?? contactAddress}
					address={contactName ? contactAddress : undefined}
					member={member}
					earlierContactCount={earlierContactCount}
					action={action}
					menuLabel={menuLabel}
					menuItems={isPhone ? undefined : menuItems}
				/>
				<div className="message-conversation-chat">
					<ConversationBubbles items={items} />
				</div>
				<MessageAnswerField
					target={target}
					contactAddress={contactAddress}
					contactName={contactName}
					mailboxAddress={mailboxAddress}
				/>
			</div>
		</article>
	);
};

export default MessageConversation;
