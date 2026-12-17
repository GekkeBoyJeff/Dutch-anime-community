// MessageConversation is an open conversation in "Berichten": on top its subject and the address it is with, whose click
// shows who that is, whether a form was answered, the button to archive it and a ⋯ menu; under it all its mails, each
// open, with what they sent on the left in white (a form of the site as a card of its questions, a mail with HTML as its
// sender made it, MailHtml) and what DAC sent on the right in yellow, with who wrote it, where it went, its formatting,
// closing and files, how far sending got and a way to send a refused one again; and the field to answer always at the
// bottom (MessageComposer). Below the desktop width it is a page of its own, with the way back to the list above it.
// "Formulieren" and "Mail" both show their conversations with it.

import { useState } from 'react';

import type { MessageChange, MessageTarget } from '@/data/messages/messages';
import { useResendAnswer, useSendReply } from '@/data/messages/messages';
import { useOpenAttachment } from '@/data/messages/openAttachment';
import { PHONE_QUERY } from '@/design-system/breakpoints.mjs';
import { useDashboard } from '@/hooks/useDashboard';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { classNames } from '@/lib/classNames';
import { formatDate, formatWhen } from '@/lib/formatDates';
import { formatFileSize } from '@/lib/formatFileSize';
import Avatar from '@/materials/basics/Avatar/Avatar';
import type { AvatarProps } from '@/materials/basics/Avatar/Avatar';
import Button from '@/materials/basics/Button/Button';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import Content from '@/materials/basics/Content/Content';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import IconMark from '@/materials/basics/IconMark/IconMark';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Link from '@/materials/basics/Link/Link';
import Tag from '@/materials/basics/Tag/Tag';
import type { TagProps } from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import FactList from '@/materials/components/FactList/FactList';
import type { Fact } from '@/materials/components/FactList/FactList';
import Menu from '@/materials/components/Menu/Menu';
import type { MenuItem } from '@/materials/components/Menu/Menu';
import Popover from '@/materials/components/Popover/Popover';
import type { SectionHeadLink } from '@/materials/components/SectionHead/SectionHead';
import type { AddressFieldSection } from '@/materials/dashboard/AddressField/AddressField';
import FileList from '@/materials/dashboard/FileList/FileList';
import MailHtml from '@/materials/dashboard/messages/MailHtml/MailHtml';
import type { MailHtmlProps } from '@/materials/dashboard/messages/MailHtml/MailHtml';
import MessageComposer from '@/materials/dashboard/messages/MessageComposer/MessageComposer';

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

// What a mail is: something they sent, or an answer of DAC and how far sending it got.
export type ConversationItemState = 'received' | ConversationAnswerState;

// What changed on the site since a form was filled in, and the way to the form as it is now: it moved to another page,
// its questions changed, or it left the site.
export type ConversationFormNotice = {
	text: string;
	// The way to the form now ("Naar /samenwerken"). Defaults to none: it is not on the site.
	action?: {
		value: string;
		url: string;
	};
};

// A form of the site as its card shows it.
export type ConversationForm = {
	// Its name ("Help mee").
	name: string;
	// The page it was filled in on ("/help-mee").
	page: string;
	// What changed on the site since. Defaults to none: the form stands as it was.
	notice?: ConversationFormNotice;
	// Its questions with their answers, in order, the message last.
	facts: Fact[];
};

// One mail of the conversation.
export type ConversationItem = {
	// Unique in the conversation.
	key: string;
	// The row of an answer, to send it again when the mail server refused it. Defaults to none: something they sent.
	answerId?: number;
	// Who wrote it: their name or address, "Jij", the name of someone else in the team who answered, or "DAC" when that
	// is not known.
	author: string;
	// When it came in or was written, as ISO text.
	at: string;
	// How it came in, after the time ("via het formulier"). Defaults to none.
	via?: string;
	// The mailbox an answer went from, short ("info@"), on the line under its writer. Defaults to none.
	from?: string;
	// The address it went to, on the line under its writer. Defaults to none.
	to?: string;
	// The addresses it went to as a copy (Cc), after that. Defaults to none.
	cc?: string[];
	// What they or DAC wrote, as typed.
	text: string;
	// What DAC wrote with its bold, italic and links, shown in place of the text. Defaults to none: the text as typed.
	html?: string;
	// The closing under an answer, as it went out, a little HTML. Defaults to none.
	closing?: string;
	// A mail that came in with HTML, shown as its sender made it in place of the text. Defaults to none: the text as
	// typed.
	mailHtml?: MailHtmlProps;
	// Something they sent sits on the left; an answer sits on the right and says how far sending got.
	state: ConversationItemState;
	// Why an answer was not delivered yet or at all, as the mail server said it, under the answer. Defaults to none.
	stateReason?: string;
	// The form of the site it was sent with: it then shows as a card of its questions, the message as the last.
	// Defaults to none: a mail.
	form?: ConversationForm;
	// The files that came with a mail or went with an answer. Defaults to none.
	attachments?: ConversationAttachment[];
};

// The member whose site account has the mail address of who it is with.
export type ConversationMember = {
	// Their name in Leden, the heading of what the click on the address shows.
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
	// The subject: the title, and the conversation's name for a screen reader.
	title: string;
	// The name of who it is with, which the click on their address shows. Defaults to none: only the address.
	contactName?: string;
	// The address of who it is with, where an answer goes.
	contactAddress: string;
	// The address of the mailbox a mail is answered from, which the answer field names. Defaults to none: a form, which
	// is always answered from contact@.
	mailboxAddress?: string;
	// The member whose site account has the address of who it is with, whom a click on the address shows. Defaults to
	// none: no member has the address, which the click says.
	member?: ConversationMember;
	// How many conversations with the same address began before this one, which the click on the address shows when no
	// member has it.
	earlierContactCount: number;
	// Whether a form was answered, as a tag beside the button ("Nog niet beantwoord", "Beantwoord"). Defaults to none:
	// a mail conversation.
	tag?: TagProps;
	// The button beside the head, "Archiveren" or "Terug naar de inbox" (buildConversationActions); on a phone its icon
	// beside the ⋯ menu.
	action: ButtonProps;
	// What the ⋯ menu is called for a screen reader.
	menuLabel: string;
	// The choices of the ⋯ menu, such as "Markeren als ongelezen" (buildConversationActions).
	menuItems: MenuItem[];
	// The mails, oldest first.
	items: ConversationItem[];
	// What an answer goes to; the conversation sends it.
	target: MessageTarget;
	// What the fields Aan, Cc and Bcc of the answer suggest while typing. Defaults to none: they take a typed address.
	addressSections?: AddressFieldSection[];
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
	action: ButtonProps;
	menuItems: MenuItem[];
};

// The button and the ⋯ menu that a form and a mail conversation share: "Archiveren" (or "Terug naar de inbox" in the
// archive) as a button beside the head, and "Markeren als ongelezen" in the ⋯ menu. The page saves the change on its own
// rows and adds its own items after these.
export const buildConversationActions = (
	isArchived: boolean,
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

// The line under the writer of an open mail, where it went: of an answer "vanaf info@ · aan …", of a mail that came in
// "aan … · cc …". Empty when it says neither.
const formatRoute = (item: ConversationItem): string => {
	const parts = [
		item.from && `vanaf ${item.from}`,
		item.to && `aan ${item.to}`,
		item.cc && item.cc.length > 0 && `cc ${item.cc.join(', ')}`,
	];

	return parts.filter(Boolean).join(' · ');
};

// What the click on the address it is with shows about them: of a member their Discord name, since when they are a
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
	// The name they gave, or their address when they gave none: the heading of what the click shows.
	name: string;
	// Their address, under the subject.
	address: string;
	// The member who has their address. Defaults to none.
	member?: ConversationMember;
	// How many conversations with their address began before this one.
	earlierContactCount: number;
};

// The address it is with, under the subject. It is a button that shows who that is under it, on a phone in a sheet from
// the bottom: the member who has the address, with the way to their dossier, or that no member has it.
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
						{address}
					</Interactive>
				)}
				title={title}
				text={address}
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
		</p>
	);
};

type ConversationHeadProps = {
	// The subject.
	title: string;
	// The name of who it is with, or their address when they gave none.
	name: string;
	// Their address.
	address: string;
	// The member who has their address, whom a click on it shows. Defaults to none.
	member?: ConversationMember;
	// How many conversations with their address began before this one.
	earlierContactCount: number;
	// Whether it was answered, as a tag beside the button ("Nog niet beantwoord"). Defaults to none.
	tag?: TagProps;
	// The button beside the head, such as "Archiveren". Defaults to none.
	action?: ButtonProps;
	// What the ⋯ menu is called for a screen reader.
	menuLabel: string;
	// The choices of the ⋯ menu. Defaults to none: on a phone the menu stands beside the way back instead.
	menuItems?: MenuItem[];
};

// The head: the subject and the address it is with, and on the right the button and the ⋯ menu.
const ConversationHead = ({
	title,
	name,
	address,
	member,
	earlierContactCount,
	action,
	menuLabel,
	menuItems,
	tag,
}: ConversationHeadProps) => (
	<div className="message-conversation-head">
		<div className="message-conversation-heading">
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
		{tag && <Tag {...tag} />}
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

// "Opnieuw versturen" beside why an answer was refused. Once that is saved the conversation loads again and its state
// says "Wordt verstuurd", until mail-sync has sent it: within seconds, or at the next minute when a run is still busy
// with its mailbox.
const ConversationResend = ({ answerId }: ConversationResendProps) => {
	const resendAnswer = useResendAnswer();

	return (
		<Button
			value="Opnieuw versturen"
			icon="rotate"
			iconPosition="start"
			variant="outline"
			size="compact"
			isPending={resendAnswer.isPending}
			onClick={() => resendAnswer.mutate(answerId)}
		/>
	);
};

type ConversationStatusProps = {
	// How far sending the answer got.
	state: ConversationAnswerState;
};

// How far sending an answer got, with its icon, in the colour of how it went.
const ConversationStatus = ({ state }: ConversationStatusProps) => (
	<span className={classNames('body is-caption message-conversation-status', `is-${state}`)}>
		<Icon name={STATE_ICONS[state]} />
		{STATE_LABELS[state]}
	</span>
);

type ConversationProblemProps = {
	// The answer that did not go out, or did not arrive yet or at all.
	item: ConversationItem;
};

// Under an answer that did not get through: why, and for one the mail server refused, the way to send it again. The
// server's own words for a delivery that is late or failed; a refusal names the mailbox whose server refused it.
const ConversationProblem = ({ item }: ConversationProblemProps) => {
	const reason = item.state === 'failed' ? `De mailserver van ${item.from ?? 'DAC'} weigerde de mail.` : item.stateReason;

	if (!reason) {
		return null;
	}

	return (
		<div className="message-conversation-problem">
			<p className={classNames('body is-caption message-conversation-reason', `is-${item.state}`)}>{reason}</p>
			{item.state === 'failed' && item.answerId !== undefined && <ConversationResend answerId={item.answerId} />}
		</div>
	);
};

type ConversationFormCardProps = {
	// The form: its name, page, what changed on the site since, and its questions.
	form: ConversationForm;
	// When it was filled in, as ISO text.
	at: string;
};

// A form of the site as it was filled in: its name, on which page and when, what changed on the site since, then each
// question with its answer, the message last.
const ConversationFormCard = ({
	form,
	at,
}: ConversationFormCardProps) => (
	<div className="message-conversation-form">
		<div className="message-conversation-form-head">
			<IconMark
				icon="file"
				size="s"
				tone="muted"
				shape="square"
			/>
			<div className="message-conversation-form-name">
				<p className="body is-small message-conversation-form-title">{`Formulier ${form.name}`}</p>
				<p className="body is-caption message-conversation-form-when">{`Ingevuld op ${form.page} · ${formatWhen(at, 'dayTime')}`}</p>
			</div>
		</div>
		{form.notice && (
			<div className="message-conversation-form-notice">
				<Icon name="info" />
				<p className="body is-caption message-conversation-form-notice-text">{form.notice.text}</p>
				{form.notice.action && (
					<Link
						value={form.notice.action.value}
						url={form.notice.action.url}
						icon="arrow-up-right"
						iconPosition="end"
					/>
				)}
			</div>
		)}
		<FactList
			items={form.facts}
			variant="stacked"
		/>
	</div>
);

type ConversationMailProps = {
	// The mail.
	item: ConversationItem;
};

// One mail, as a card: its writer and where it went, how far sending got and when, what it says, its closing and files,
// and what went wrong.
const ConversationMail = ({ item }: ConversationMailProps) => {
	const files = useOpenAttachment();

	if (item.form) {
		return (
			<ConversationFormCard
				form={item.form}
				at={item.at}
			/>
		);
	}

	const fileCount = item.attachments?.length ?? 0;
	const route = formatRoute(item);

	return (
		<div className="message-conversation-mail">
			<div className="message-conversation-mail-head">
				<Avatar
					name={item.author}
					size={32}
				/>
				<div className="message-conversation-mail-from">
					<p className="body is-small message-conversation-author">{item.author}</p>
					{route && <p className="body is-caption message-conversation-route">{route}</p>}
				</div>
				{item.state !== 'received' && <ConversationStatus state={item.state} />}
				<span className="body is-caption message-conversation-when">
					{[formatWhen(item.at, 'dayTime'), item.via].filter(Boolean).join(' · ')}
				</span>
			</div>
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
			{item.closing && (
				<Content
					value={item.closing}
					size="standard"
				/>
			)}
			{fileCount > 0 && (
				<FileList
					variant="tiles"
					items={(item.attachments ?? []).map((attachment) => ({
						key: String(attachment.id),
						name: attachment.file_name,
						sub: `${formatFileSize(attachment.size_bytes)} · Openen`,
						isPending: files.fetchingIds.includes(attachment.id),
						onOpen: () => files.open(attachment),
					}))}
				/>
			)}
			<ConversationProblem item={item} />
		</div>
	);
};

type ConversationMailsProps = {
	// The mails, oldest first.
	items: ConversationItem[];
};

// The mails, oldest first, each open: what they sent on the left in white, what DAC sent on the right in yellow.
const ConversationMails = ({ items }: ConversationMailsProps) => (
	<ol className="message-conversation-items">
		{items.map((item) => (
			<li
				key={item.key}
				className={classNames('message-conversation-item', item.state !== 'received' && 'is-answer')}
			>
				<ConversationMail item={item} />
			</li>
		))}
	</ol>
);

// The chat lays out from its end (column-reverse), so it opens at the newest mail, right above the field, and a new
// answer appears there; older ones scroll up. On a phone the button beside the head, as its icon alone, and the ⋯ menu
// stand at the right of the way back, where they would not fit beside the subject.
const MessageConversation = ({
	back,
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
	addressSections = [],
	tag,
}: MessageConversationProps) => {
	const { own } = useDashboard();
	const isPhone = useMediaQuery(PHONE_QUERY);
	const sendReply = useSendReply();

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
					<div className="message-conversation-back-actions">
						<Button
							{...action}
							value=""
							ariaLabel={action.value}
						/>
						<Menu
							triggerLabel={menuLabel}
							items={menuItems}
						/>
					</div>
				)}
			</div>
			<div className="message-conversation-box">
				<ConversationHead
					title={title}
					name={contactName ?? contactAddress}
					address={contactAddress}
					member={member}
					earlierContactCount={earlierContactCount}
					tag={tag}
					action={isPhone ? undefined : action}
					menuLabel={menuLabel}
					menuItems={isPhone ? undefined : menuItems}
				/>
				<div className="message-conversation-chat">
					<ConversationMails items={items} />
				</div>
				<MessageComposer
					to={[{
						address: contactAddress,
						name: contactName,
					}]}
					mailboxAddress={mailboxAddress}
					addressSections={addressSections}
					onSend={(draft) => sendReply.mutateAsync({
						target,
						ownMemberId: own.id,
						draft,
					})}
				/>
			</div>
		</article>
	);
};

export default MessageConversation;
