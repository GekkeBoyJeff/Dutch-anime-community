// MessageComposer is a mail of DAC while it is written: who it goes to (Aan, Cc, Bcc), its text with the closing that
// goes under it and its files, and "Versturen". As an answer it stands at the bottom of every open form and mail
// conversation (MessageConversation), a rounded line until it gets the focus; as "Nieuwe mail" (MailPage) it also has
// the mailbox it goes from and its subject.

import { useQuery } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import type { ChangeEvent } from 'react';

import type { OwnMember } from '@/data/me/viewer';
import { closingsQuery } from '@/data/messages/closings';
import { useSendNewMail } from '@/data/messages/mail';
import { useSendReply } from '@/data/messages/messages';
import type { MessageTarget } from '@/data/messages/messages';
import { openChosenFile } from '@/data/messages/openAttachment';
import { PHONE_QUERY } from '@/design-system/breakpoints.mjs';
import { useDashboard } from '@/hooks/useDashboard';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { useOverlay } from '@/hooks/useOverlay';
import { classNames } from '@/lib/classNames';
import { formatFileSize } from '@/lib/formatFileSize';
import { formatList } from '@/lib/formatList';
import { CLOSING_URL } from '@/lib/messages/buildMessageUrls';
import { fillClosing, summarizeClosing } from '@/lib/messages/fillClosing';
import { formatMailboxName } from '@/lib/messages/formatMailboxName';
import { FORMS_MAILBOX_ADDRESS } from '@/lib/messages/formsMailbox';
import { notify } from '@/lib/notify';
import Button from '@/materials/basics/Button/Button';
import Content from '@/materials/basics/Content/Content';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Title from '@/materials/basics/Title/Title';
import Menu from '@/materials/components/Menu/Menu';
import type { MenuItem } from '@/materials/components/Menu/Menu';
import Modal from '@/materials/components/Modal/Modal';
import AddressField from '@/materials/dashboard/AddressField/AddressField';
import type { AddressChoice, AddressFieldSection, AddressFieldTaken } from '@/materials/dashboard/AddressField/AddressField';
import FileList from '@/materials/dashboard/FileList/FileList';
import MailBanner from '@/materials/dashboard/messages/MailBanner/MailBanner';
import RichTextField from '@/materials/forms/RichTextField/RichTextField';
import TextInput from '@/materials/forms/TextInput/TextInput';

// A mailbox a new mail can go from, with the names of the others who hold it ("Jij en Bram").
export type ComposerMailbox = {
	id: number;
	address: string;
	// Empty when only the member holds it.
	otherHolders: string[];
};

// The mail as "Versturen" stores it.
export type MessageDraft = {
	to: string;
	cc: string[];
	bcc: string[];
	// Empty for an answer, which keeps the subject of its conversation.
	subject: string;
	html: string;
	closing: string | null;
	files: File[];
};

// 'answer' stands at the bottom of a conversation, a rounded line until it gets the focus; 'new' is "Nieuwe mail":
// always open, with its heading, the mailbox it goes from and its subject, and on a phone a page of its own over the
// dashboard's bars.
export type MessageComposerVariant = 'answer' | 'new';

export type MessageComposerProps = {
	// Which of the two (see MessageComposerVariant). Defaults to answer.
	variant?: MessageComposerVariant;
	// Who it goes to at first: of an answer who the conversation is with, of a new mail who "Mail sturen" was for, or
	// none.
	to: AddressChoice[];
	// The form or conversation an answer goes to. Defaults to none: a new mail, which starts a conversation of its own.
	target?: MessageTarget;
	// The address of the mailbox an answer goes from, which it names ("vanaf …"): a mail's, or contact@ for a form.
	// Defaults to none: a new mail, which has its own choice.
	mailboxAddress?: string;
	// The mailboxes a new mail can go from: those the member holds. Defaults to none: an answer.
	mailboxes?: ComposerMailbox[];
	// What the fields Aan, Cc and Bcc suggest while typing.
	addressSections: AddressFieldSection[];
	// Called with the conversation a new mail started, once it is stored. Only with variant new. Defaults to none.
	onSent?: (conversationId: number) => void;
	// Called when a new mail is closed without sending, after asking when something is written. Only with variant new.
	onClose?: () => void;
	// Whether a new mail is on screen; one closed with the back button stays as written, out of sight. Defaults to true.
	open?: boolean;
};

// The closings the member picks from the choice of a closing: DAC's, their own, or none.
type PickableClosing = 'everyone' | 'own' | 'none';

// Which closing goes under this mail: one picked, or one changed in this mail only.
type ComposerClosingChoice = PickableClosing | 'changed';

// What the choice of a closing calls each closing.
const CLOSING_LABELS: Record<PickableClosing, string> = {
	everyone: 'Die van DAC',
	own: 'Mijn eigen',
	none: 'Geen afsluiting',
};

// The icon of each closing in its choice: DAC's for everyone, the member's own, or none.
const CLOSING_ICONS: Record<PickableClosing, IconName> = {
	everyone: 'users',
	own: 'user',
	none: 'close',
};

// The heading of the choice of a closing, and the name of its button for a screen reader.
const CLOSING_HEADING = 'Afsluiting van deze mail';

// The line under "Geen afsluiting": without a closing the mail ends with its text, without the picture either.
const NO_CLOSING_TEXT = 'Alleen je eigen tekst';

// The files a mail may take, the same as reply_to_message(), send_new_mail() and the bucket mail-answer-files allow: at
// most 10, each at most 10 MB, at most 20 MB together.
const MAX_FILES = 10;
const MAX_FILE_BYTES = 10 * 1024 * 1024;
const MAX_TOTAL_BYTES = 20 * 1024 * 1024;

// Why these files cannot go with one mail, in the words of the toast; undefined when they can.
const findFilesProblem = (files: File[]): string | undefined => {
	const tooLarge = files.find((file) => file.size > MAX_FILE_BYTES);
	let totalBytes = 0;

	for (const file of files) {
		totalBytes += file.size;
	}

	if (files.length > MAX_FILES) {
		return `Een mail heeft hoogstens ${MAX_FILES} bestanden.`;
	}

	if (tooLarge) {
		return `${tooLarge.name} is groter dan 10 MB.`;
	}

	if (totalBytes > MAX_TOTAL_BYTES) {
		return 'Samen zijn de bestanden groter dan 20 MB.';
	}

	return undefined;
};

// A filled closing on one line ("Groetjes, Yuki Tan · Dutch Anime Community").
const toClosingLine = (closing: string): string => summarizeClosing(closing).replace('\n', ' ');

type ComposerFilesProps = {
	// The files chosen for the mail.
	files: File[];
	// Called with a file to take out.
	onRemove: (file: File) => void;
};

// The files chosen for the mail as tiles, each with a cross that takes it out.
const ComposerFiles = ({
	files,
	onRemove,
}: ComposerFilesProps) => (
	<FileList
		variant="tiles"
		items={files.map((file, index) => ({
			key: `${index}-${file.name}`,
			name: file.name,
			sub: formatFileSize(file.size),
			onOpen: () => openChosenFile(file),
			onRemove: () => onRemove(file),
		}))}
	/>
);

type ChangedClosingProps = {
	// The closing as changed in this mail, a little HTML.
	value: string;
	// Called with the closing as it is typed.
	onValueChange: (html: string) => void;
	// Puts the usual closing back.
	onReset: () => void;
};

// A closing changed in this mail only, in a soft box under the text: its heading with "Terugzetten" at the end, the
// closing to type in place, and under it the picture with DAC's leaves and name.
const ChangedClosing = ({
	value,
	onValueChange,
	onReset,
}: ChangedClosingProps) => (
	<div className="message-composer-changed">
		<p className="body is-caption message-composer-changed-head">
			<Icon name="edit" />
			Afsluiting, alleen in deze mail
			<Interactive
				className="message-composer-changed-reset"
				value="Terugzetten"
				onClick={onReset}
			/>
		</p>
		<RichTextField
			value={value}
			onValueChange={onValueChange}
			ariaLabel={CLOSING_HEADING}
			variant="plain"
		/>
		<MailBanner />
	</div>
);

type ComposerClosingSheetProps = {
	// Whether it is open.
	open: boolean;
	// The closing picked now.
	choice: PickableClosing;
	// The closing that goes out, a little HTML; null for none.
	closing: string | null;
	// The other closings the member may pick.
	otherChoices: PickableClosing[];
	// Called with the closing picked.
	onPick: (choice: PickableClosing) => void;
	// "Aanpassen in deze mail" and "Naar Afsluiting", the same as in the menu of a wider screen.
	actions: MenuItem[];
	// Called when it closes.
	onClose: () => void;
};

// On a phone, the choice of a closing as a sheet from the bottom: the closing that goes out, with the picture of DAC's
// leaves and name under it, and a button for each other closing, for "Aanpassen in deze mail" and for "Naar
// Afsluiting".
const ComposerClosingSheet = ({
	open,
	choice,
	closing,
	otherChoices,
	onPick,
	actions,
	onClose,
}: ComposerClosingSheetProps) => (
	<Modal
		open={open}
		title={CLOSING_HEADING}
		text={CLOSING_LABELS[choice]}
		className="message-composer-sheet"
		onClose={onClose}
	>
		{closing && (
			<div className="message-composer-sheet-closing">
				<Content
					value={closing}
					size="small"
				/>
				<MailBanner />
			</div>
		)}
		<div className="message-composer-sheet-actions">
			{otherChoices.map((other) => (
				<Button
					key={other}
					value={CLOSING_LABELS[other]}
					variant="outline"
					size="small"
					onClick={() => onPick(other)}
				/>
			))}
			{actions.map((action) => (
				<Button
					key={action.label}
					value={action.label}
					icon={action.icon}
					url={action.url}
					variant="outline"
					size="small"
					onClick={action.onClick}
				/>
			))}
		</div>
	</Modal>
);

type ComposerClosingPickerProps = {
	// Whether the screen is a phone: the choice is then a sheet from the bottom instead of a menu.
	isPhone: boolean;
	// The closing picked now.
	choice: PickableClosing;
	// The closing that goes out, a little HTML; null for none.
	closing: string | null;
	// The closings the member may pick, in order.
	choices: PickableClosing[];
	// What each closing says, a little HTML; null for none and while the closings load.
	texts: Record<PickableClosing, string | null>;
	// Called with the closing picked.
	onPick: (choice: PickableClosing) => void;
	// Makes the closing a text of this mail only.
	onChange: () => void;
};

// The closing that goes out as one grey line under the text ("Groetjes, Yuki Tan · Dutch Anime Community", or "Geen
// afsluiting"), which opens the choice of a closing under the heading "Afsluiting van deze mail": each closing with
// what it says, then "Aanpassen in deze mail" and "Naar Afsluiting". From the tablet up the choice is a menu at the
// line, on a phone a sheet from the bottom.
const ComposerClosingPicker = ({
	isPhone,
	choice,
	closing,
	choices,
	texts,
	onPick,
	onChange,
}: ComposerClosingPickerProps) => {
	const [isSheetOpen, setIsSheetOpen] = useState(false);
	const line = closing ? toClosingLine(closing) : CLOSING_LABELS[choice];
	const ariaLabel = `${CLOSING_HEADING}: ${CLOSING_LABELS[choice]}`;
	const actions: MenuItem[] = [
		{
			label: 'Aanpassen in deze mail',
			icon: 'edit',
			onClick: () => {
				setIsSheetOpen(false);
				onChange();
			},
		},
		{
			label: 'Naar Afsluiting',
			icon: 'arrow-right',
			url: CLOSING_URL,
		},
	];

	if (isPhone) {
		return (
			<>
				<Interactive
					className="message-composer-closing"
					ariaLabel={ariaLabel}
					ariaExpanded={isSheetOpen}
					onClick={() => setIsSheetOpen(true)}
				>
					<Icon name="edit" />
					<span className="message-composer-closing-text">{line}</span>
				</Interactive>
				<ComposerClosingSheet
					open={isSheetOpen}
					choice={choice}
					closing={closing}
					otherChoices={choices.filter((other) => other !== choice)}
					onPick={(picked) => {
						setIsSheetOpen(false);
						onPick(picked);
					}}
					actions={actions}
					onClose={() => setIsSheetOpen(false)}
				/>
			</>
		);
	}

	return (
		<Menu
			heading={CLOSING_HEADING}
			value={CLOSING_LABELS[choice]}
			items={choices.map((other) => {
				const text = texts[other];

				return {
					label: CLOSING_LABELS[other],
					icon: CLOSING_ICONS[other],
					description: text ? toClosingLine(text) : NO_CLOSING_TEXT,
				};
			})}
			actions={actions}
			onValueChange={(label) => {
				const picked = choices.find((other) => CLOSING_LABELS[other] === label);

				if (picked) {
					onPick(picked);
				}
			}}
		>
			<Interactive
				className="message-composer-closing"
				ariaLabel={ariaLabel}
			>
				<Icon name="edit" />
				<span className="message-composer-closing-text">{line}</span>
			</Interactive>
		</Menu>
	);
};

// The closing of a mail while it is written.
type ComposerClosingState = {
	// The closings the member may pick, in order.
	choices: PickableClosing[];
	// What each closing says, a little HTML with the member's name; null for none and while the closings load.
	texts: Record<PickableClosing, string | null>;
	// The closing picked, or the one changed in this mail only.
	choice: ComposerClosingChoice;
	// The closing that goes out, a little HTML; null for none.
	closing: string | null;
	// The closing as changed in this mail only.
	changedText: string;
	// Whether the closings still load.
	isLoading: boolean;
	pick: (choice: PickableClosing) => void;
	setChangedText: (html: string) => void;
	// Makes the closing that goes out a text of this mail only, to change in place.
	startChange: () => void;
	// Back to the closing chosen on "Berichten › Afsluiting".
	reset: () => void;
};

// The closing under a mail: until the member picks another for this mail, the one they chose on "Berichten ›
// Afsluiting". When the closings did not load, the mail goes without one.
const useComposerClosing = (own: OwnMember): ComposerClosingState => {
	const closings = useQuery(closingsQuery(own));
	const [chosen, setChosen] = useState<ComposerClosingChoice>();
	const [changedText, setChangedText] = useState('');
	const texts: Record<PickableClosing, string | null> = {
		everyone: closings.data ? fillClosing(closings.data.everyone, own.name) : null,
		own: closings.data?.own ? fillClosing(closings.data.own.body, own.name) : null,
		none: null,
	};
	const choice = chosen ?? (closings.data?.own?.is_used ? 'own' : 'everyone');
	const closing = choice === 'changed' ? changedText || null : texts[choice];

	return {
		// "Mijn eigen" only for a member who wrote one.
		choices: texts.own ? ['everyone', 'own', 'none'] : ['everyone', 'none'],
		texts,
		choice,
		closing,
		changedText,
		isLoading: closings.isPending,
		pick: setChosen,
		setChangedText,
		startChange: () => {
			setChangedText(closing ?? texts.everyone ?? '');
			setChosen('changed');
		},
		reset: () => {
			setChosen(undefined);
			setChangedText('');
		},
	};
};

type ComposerClosingProps = {
	// Whether the screen is a phone: the choice is then a sheet from the bottom.
	isPhone: boolean;
	// The closing of the mail.
	closing: ComposerClosingState;
};

// The closing under the text: one grey line that opens the choice of a closing, or a text of this mail only.
const ComposerClosing = ({
	isPhone,
	closing,
}: ComposerClosingProps) => {
	if (closing.choice === 'changed') {
		return (
			<ChangedClosing
				value={closing.changedText}
				onValueChange={closing.setChangedText}
				onReset={closing.reset}
			/>
		);
	}

	return (
		<ComposerClosingPicker
			isPhone={isPhone}
			choice={closing.choice}
			closing={closing.closing}
			choices={closing.choices}
			texts={closing.texts}
			onPick={closing.pick}
			onChange={closing.startChange}
		/>
	);
};

// The fields of who a mail goes to, and the word each one's row shows.
type AddressRow = 'to' | 'cc' | 'bcc';

const ADDRESS_ROW_LABELS: Record<AddressRow, string> = {
	to: 'Aan',
	cc: 'Cc',
	bcc: 'Bcc',
};

const ADDRESS_ROWS: AddressRow[] = ['to', 'cc', 'bcc'];

// How many addresses Cc and Bcc each hold at most, as private.clean_mail_addresses() allows; Aan holds one.
const MAX_COPIES = 20;

// The grey text in the field while nothing is typed: whom an answer goes to ("Antwoord aan events@jaarbeurs.nl"); a new
// mail asks for its text.
const buildPlaceholder = (variant: MessageComposerVariant, to: AddressChoice[]): string => {
	if (variant === 'new') {
		return 'Schrijf je mail';
	}

	return to[0] ? `Antwoord aan ${to[0].address}` : 'Schrijf een antwoord';
};

// What "Mail weggooien?" says: who the mail was for, when anyone, and that throwing it away cannot be undone.
const buildDiscardText = (to: AddressChoice | undefined): string => {
	const recipient = to ? ` aan ${to.name ?? to.address}` : '';

	return `Je mail${recipient} is nog niet verstuurd. Weggooien kan niet terug.`;
};

// Who holds a mailbox, under it in "Versturen vanaf": "Jij", or "Jij en Bram"; the mailbox of the forms says that the
// answers to forms go from it too.
const formatHolders = (mailbox: ComposerMailbox): string => {
	const holders = formatList(['Jij', ...mailbox.otherHolders]);

	return mailbox.address === FORMS_MAILBOX_ADDRESS ? `${holders} · ook de antwoorden op formulieren` : holders;
};

// The addresses the other two fields hold, which one field shows grey with where they stand.
const findTaken = (addresses: Record<AddressRow, AddressChoice[]>, own: AddressRow): AddressFieldTaken[] => ADDRESS_ROWS
	.filter((row) => row !== own)
	.flatMap((row) => addresses[row].map((choice) => ({
		address: choice.address,
		text: `staat al bij ${ADDRESS_ROW_LABELS[row]}`,
	})));

type ComposerSendProps = {
	// Whether it is the round button with only the arrow, at the end of an answer on a phone.
	isRound: boolean;
	// Whether it is off: nothing typed, nobody in Aan, no subject, or the closings still load.
	disabled: boolean;
	// Whether the files go up and the mail is stored.
	isPending: boolean;
	onClick: () => void;
};

// "Versturen", with the arrow before the word, or as a round button with the arrow alone.
const ComposerSend = ({
	isRound,
	disabled,
	isPending,
	onClick,
}: ComposerSendProps) => (
	<Button
		value={isRound ? undefined : 'Versturen'}
		ariaLabel="Versturen"
		icon="send"
		iconPosition="start"
		size={isRound ? undefined : 'small'}
		disabled={disabled}
		isPending={isPending}
		onClick={onClick}
	/>
);

type ComposerHeadProps = {
	// Whether the screen is a phone: the cross then stands on the left, "Nieuwe mail" in the middle and "Versturen" on
	// the right; from the tablet up the cross stands on the right.
	isPhone: boolean;
	// "Versturen", on a phone.
	send: ComposerSendProps;
	// Called when the cross is pressed.
	onClose: () => void;
};

// The heading of a new mail with the cross that closes it, and on a phone "Versturen".
const ComposerHead = ({
	isPhone,
	send,
	onClose,
}: ComposerHeadProps) => (
	<div className="message-composer-head">
		<Button
			ariaLabel="Nieuwe mail sluiten"
			icon="close"
			variant="outline"
			className="is-last"
			onClick={onClose}
		/>
		<Title
			text="Nieuwe mail"
			size={isPhone ? 4 : 3}
			element="h2"
		/>
		{isPhone && (
			<ComposerSend
				{...send}
				isRound={false}
			/>
		)}
	</div>
);

type ComposerFromProps = {
	// The mailboxes it can go from.
	mailboxes: ComposerMailbox[];
	// The one chosen.
	mailbox: ComposerMailbox;
	// Called with the mailbox chosen.
	onChoose: (mailbox: ComposerMailbox) => void;
};

// The row "Van" of a new mail: the mailbox it goes from, and with more than one a menu "Versturen vanaf" with each and
// who holds it.
const ComposerFrom = ({
	mailboxes,
	mailbox,
	onChoose,
}: ComposerFromProps) => (
	<div className="message-composer-row">
		<span className="body is-small message-composer-label">Van</span>
		{mailboxes.length === 1 && <span className="body is-small message-composer-from">{mailbox.address}</span>}
		{mailboxes.length > 1 && (
			<Menu
				heading="Versturen vanaf"
				caption="Alleen de mailboxen die je hebt"
				value={mailbox.address}
				items={mailboxes.map((other) => ({
					label: other.address,
					icon: 'at-sign',
					description: formatHolders(other),
				}))}
				onValueChange={(address) => {
					const chosen = mailboxes.find((other) => other.address === address);

					if (chosen) {
						onChoose(chosen);
					}
				}}
			>
				<Interactive
					className="body is-small message-composer-from"
					ariaLabel={`Versturen vanaf ${mailbox.address}`}
				>
					{mailbox.address}
					<Icon name="chevron-down" />
				</Interactive>
			</Menu>
		)}
	</div>
);

type ComposerAddressRowsProps = {
	// Whether the screen is a phone: Cc and Bcc are then always rows, an empty one with the grey "Toevoegen".
	isPhone: boolean;
	// The addresses of each field.
	addresses: Record<AddressRow, AddressChoice[]>;
	// The rows Cc and Bcc that were added; Aan is always there.
	shownRows: AddressRow[];
	// What the fields suggest while typing.
	sections: AddressFieldSection[];
	// Called with a field and its addresses after a change.
	onChange: (row: AddressRow, addresses: AddressChoice[]) => void;
	// Called with Cc or Bcc when its button adds its row.
	onShowRow: (row: AddressRow) => void;
};

// The rows Aan, Cc and Bcc. From the tablet up Cc and Bcc are buttons on the right of Aan until they add their row. An
// address that stands in another field is grey in the suggestions.
const ComposerAddressRows = ({
	isPhone,
	addresses,
	shownRows,
	sections,
	onChange,
	onShowRow,
}: ComposerAddressRowsProps) => {
	const visibleRows = ADDRESS_ROWS.filter((row) => row === 'to' || isPhone || shownRows.includes(row));
	const hiddenRows = ADDRESS_ROWS.filter((row) => !visibleRows.includes(row));

	return visibleRows.map((row) => (
		<div
			key={row}
			className="message-composer-row"
		>
			<span className="body is-small message-composer-label">{ADDRESS_ROW_LABELS[row]}</span>
			<AddressField
				value={addresses[row]}
				onValueChange={(value) => onChange(row, value)}
				ariaLabel={ADDRESS_ROW_LABELS[row]}
				sections={sections}
				taken={findTaken(addresses, row)}
				max={row === 'to' ? 1 : MAX_COPIES}
				placeholder={row === 'to' ? undefined : 'Toevoegen'}
			/>
			{row === 'to' && hiddenRows.map((other) => (
				<Button
					key={other}
					value={ADDRESS_ROW_LABELS[other]}
					variant="text"
					size="compact"
					onClick={() => onShowRow(other)}
				/>
			))}
		</div>
	));
};

type ComposerSubjectProps = {
	// What was typed.
	value: string;
	// Called with what is typed.
	onValueChange: (value: string) => void;
};

// The row "Onderwerp" of a new mail.
const ComposerSubject = ({
	value,
	onValueChange,
}: ComposerSubjectProps) => (
	<div className="message-composer-row">
		<span className="body is-small message-composer-label">Onderwerp</span>
		<TextInput
			value={value}
			onChange={(change) => onValueChange(change.currentTarget.value)}
			aria-label="Onderwerp"
			variant="plain"
		/>
	</div>
);

type ComposerToolsProps = {
	// Whether the box is open: before that the row holds only the paperclip.
	isOpen: boolean;
	// Whether it is a new mail, with the bin that throws it away.
	isNew: boolean;
	// Called with the place for the text's bar, once it is there; undefined where the bar stands on a phone's keyboard.
	onTextToolsSlot?: (slot: HTMLSpanElement | null) => void;
	// The mailbox it goes from, as the row names it; undefined where the row leaves it out.
	fromLine?: string;
	// "Versturen"; undefined where it stands in the heading.
	send?: ComposerSendProps;
	// Opens the choice of files.
	onAttach: () => void;
	// Called by the bin.
	onDiscard: () => void;
};

// The bottom row of the box: the text's bar, the paperclip, the mailbox it goes from, the bin of a new mail and
// "Versturen". Below the tablet width the paperclip stands first.
const ComposerTools = ({
	isOpen,
	isNew,
	onTextToolsSlot,
	fromLine,
	send,
	onAttach,
	onDiscard,
}: ComposerToolsProps) => (
	<div className="message-composer-tools">
		{isOpen && onTextToolsSlot && (
			<span
				ref={onTextToolsSlot}
				className="message-composer-text-tools"
			/>
		)}
		<Interactive
			className="message-composer-tool is-first"
			icon="paperclip"
			value="Bijlage toevoegen"
			onClick={onAttach}
		/>
		{isOpen && fromLine && <p className="body is-caption message-composer-mailbox">vanaf {fromLine}</p>}
		{isOpen && isNew && (
			<Interactive
				className="message-composer-tool"
				icon="trash"
				value="Mail weggooien"
				onClick={onDiscard}
			/>
		)}
		{isOpen && send && <ComposerSend {...send} />}
	</div>
);

// An answer is a rounded line until the focus is anywhere in it, then a box that stays open until the mail is sent; a
// new mail is that box from the start. There are no drafts: closing a new mail with something written asks first. The
// text grows with what is typed, up to eight lines on a phone and a fifth of the screen's height on a wider screen (an
// answer); past that it scrolls inside the box. Aan is who the page gives until the member changes it.
const MessageComposer = ({
	variant = 'answer',
	to: firstTo,
	target,
	mailboxAddress,
	mailboxes = [],
	addressSections,
	onSent,
	onClose,
	open = true,
}: MessageComposerProps) => {
	const { own } = useDashboard();
	const isPhone = useMediaQuery(PHONE_QUERY);
	const closing = useComposerClosing(own);
	const sendReply = useSendReply();
	const sendNewMail = useSendNewMail();
	const fileInput = useRef<HTMLInputElement>(null);
	const [html, setHtml] = useState('');
	const [files, setFiles] = useState<File[]>([]);
	const [chosenAddresses, setChosenAddresses] = useState<Partial<Record<AddressRow, AddressChoice[]>>>({});
	const [shownRows, setShownRows] = useState<AddressRow[]>([]);
	const [subject, setSubject] = useState('');
	const [chosenMailbox, setChosenMailbox] = useState<ComposerMailbox>();
	const [hasFocused, setHasFocused] = useState(false);
	const [isDiscardOpen, setIsDiscardOpen] = useState(false);
	// The place in the bottom row where the text's bar stands: from the tablet up, and in a new mail on a phone too; an
	// answer on a phone has it on the keyboard.
	const [textToolsSlot, setTextToolsSlot] = useState<HTMLSpanElement | null>(null);
	const isNew = variant === 'new';
	const hasTextToolsSlot = !isPhone || isNew;
	// On a phone a new mail has "Versturen" in its heading, and its bottom row leaves out the mailbox it goes from.
	const isSendInHead = isPhone && isNew;
	const mailbox = chosenMailbox ?? mailboxes[0];
	const fromAddress = isNew ? mailbox?.address : mailboxAddress;
	const addresses: Record<AddressRow, AddressChoice[]> = {
		to: chosenAddresses.to ?? firstTo,
		cc: chosenAddresses.cc ?? [],
		bcc: chosenAddresses.bcc ?? [],
	};
	const isWritten = html !== '' || files.length > 0 || subject !== '' || addresses.cc.length > 0 || addresses.bcc.length > 0;
	const isOpen = isNew || hasFocused || isWritten || closing.choice === 'changed' || shownRows.length > 0;
	// A new mail needs a mailbox and a subject; an answer the form or conversation it answers.
	const hasWhereItGoes = isNew ? mailbox !== undefined && subject.trim() !== '' : target !== undefined;
	const canSend = html !== '' && addresses.to.length > 0 && !closing.isLoading && hasWhereItGoes;
	// The mailbox it goes from as the bottom row names it: in full from the tablet up while open, else in short.
	const fromLine = fromAddress && (isPhone || !isOpen) ? formatMailboxName(fromAddress) : fromAddress;

	// The files picked go after the ones already chosen; the input is emptied so the same file can be picked again.
	const handleFilesPicked = (change: ChangeEvent<HTMLInputElement>) => {
		const picked = [...(change.currentTarget.files ?? [])];
		const nextFiles = [...files, ...picked];
		const problem = findFilesProblem(nextFiles);

		change.currentTarget.value = '';

		if (problem) {
			notify({
				type: 'error',
				title: problem,
			});
			return;
		}

		setFiles(nextFiles);
	};

	// Back to the start: empty, closed, to who the page gives.
	const handleEmpty = () => {
		setHtml('');
		setFiles([]);
		closing.reset();
		setChosenAddresses({});
		setShownRows([]);
		setSubject('');
		setHasFocused(false);
	};

	// Stores the mail: a new mail from the mailbox chosen, an answer in its form or conversation. Once it is stored the
	// composer empties; when it fails the save says so in a toast and the mail stays as written.
	const handleSend = () => {
		const draft: MessageDraft = {
			to: addresses.to[0]?.address ?? '',
			cc: addresses.cc.map((choice) => choice.address),
			bcc: addresses.bcc.map((choice) => choice.address),
			subject: subject.trim(),
			html,
			closing: closing.closing,
			files,
		};

		if (isNew && mailbox) {
			sendNewMail.mutate({
				mailboxId: mailbox.id,
				ownMemberId: own.id,
				draft,
			}, {
				onSuccess: (conversationId) => {
					handleEmpty();
					onSent?.(conversationId);
				},
			});
			return;
		}

		if (target) {
			sendReply.mutate({
				target,
				ownMemberId: own.id,
				draft,
			}, { onSuccess: handleEmpty });
		}
	};

	// The cross and the bin of a new mail: at once when nothing is written, else after "Mail weggooien?".
	const handleDiscard = () => {
		if (isWritten) {
			setIsDiscardOpen(true);
			return;
		}

		onClose?.();
	};

	// On a phone a new mail is a page of its own over the dashboard: the page behind it stands still, and Escape does
	// what the cross does.
	useOverlay(isNew && isPhone && open, handleDiscard);

	const send: ComposerSendProps = {
		isRound: isPhone,
		disabled: !canSend,
		isPending: sendReply.isPending || sendNewMail.isPending,
		onClick: handleSend,
	};

	return (
		<div
			className={classNames('message-composer', isOpen && 'is-open', isNew && 'is-new')}
			onFocus={() => setHasFocused(true)}
		>
			{isNew && (
				<ComposerHead
					isPhone={isPhone}
					send={send}
					onClose={handleDiscard}
				/>
			)}
			<div className="message-composer-box">
				{isNew && mailbox && (
					<ComposerFrom
						mailboxes={mailboxes}
						mailbox={mailbox}
						onChoose={setChosenMailbox}
					/>
				)}
				{isOpen && (
					<ComposerAddressRows
						isPhone={isPhone}
						addresses={addresses}
						shownRows={shownRows}
						sections={addressSections}
						onChange={(row, value) => setChosenAddresses({
							...chosenAddresses,
							[row]: value,
						})}
						onShowRow={(row) => setShownRows([...shownRows, row])}
					/>
				)}
				{isNew && (
					<ComposerSubject
						value={subject}
						onValueChange={setSubject}
					/>
				)}
				<RichTextField
					value={html}
					onValueChange={setHtml}
					ariaLabel={isNew ? 'Tekst van de mail' : `Antwoord aan ${addresses.to[0]?.address ?? ''}`}
					placeholder={buildPlaceholder(variant, addresses.to)}
					variant="plain"
					barTarget={hasTextToolsSlot ? textToolsSlot : undefined}
				/>
				{!isOpen && !isPhone && fromLine && <p className="body is-caption message-composer-mailbox">vanaf {fromLine}</p>}
				{isOpen && (
					<ComposerClosing
						isPhone={isPhone}
						closing={closing}
					/>
				)}
				{isOpen && files.length > 0 && (
					<ComposerFiles
						files={files}
						onRemove={(removed) => setFiles(files.filter((file) => file !== removed))}
					/>
				)}
				<ComposerTools
					isOpen={isOpen}
					isNew={isNew}
					onTextToolsSlot={hasTextToolsSlot ? setTextToolsSlot : undefined}
					fromLine={isSendInHead ? undefined : fromLine}
					send={isSendInHead ? undefined : send}
					onAttach={() => fileInput.current?.click()}
					onDiscard={handleDiscard}
				/>
			</div>
			<input
				ref={fileInput}
				type="file"
				multiple
				hidden
				onChange={handleFilesPicked}
			/>
			{isNew && (
				<Modal
					open={isDiscardOpen}
					title="Mail weggooien?"
					text={buildDiscardText(addresses.to[0])}
					variant="danger"
					confirmLabel="Weggooien"
					cancelLabel="Verder schrijven"
					onConfirm={() => {
						setIsDiscardOpen(false);
						onClose?.();
					}}
					onClose={() => setIsDiscardOpen(false)}
				/>
			)}
		</div>
	);
};

export default MessageComposer;
