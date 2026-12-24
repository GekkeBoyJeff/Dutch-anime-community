import { useQuery } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import type { ChangeEvent } from 'react';

import type { OwnMember } from '@/data/viewer';
import { PHONE_QUERY } from '@/design-system/breakpoints.mjs';
import { useDashboard } from '@/hooks/useDashboard';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { useOverlay } from '@/hooks/useOverlay';
import { classNames } from '@/lib/classNames';
import { formatFileSize } from '@/lib/formatFileSize';
import { formatList } from '@/lib/formatList';
import { notify } from '@/lib/notify';
import { CLOSING_URL } from '@/lib/urls/buildMessageUrls';
import Button from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Title from '@/materials/basics/Title/Title';
import Menu from '@/materials/components/Menu/Menu';
import type { MenuItem } from '@/materials/components/Menu/Menu';
import Modal from '@/materials/components/Modal/Modal';
import AddressField from '@/materials/dashboard/AddressField/AddressField';
import type { AddressFieldTaken } from '@/materials/dashboard/AddressField/AddressField';
import FileTiles from '@/materials/dashboard/FileTiles/FileTiles';
import RichTextField from '@/materials/forms/RichTextField/RichTextField';
import TextInput from '@/materials/forms/TextInput/TextInput';
import MailBanner from '@/modules/messages/components/MailBanner/MailBanner';
import { openChosenFile } from '@/modules/messages/data/attachments';
import { closingsQuery } from '@/modules/messages/data/closings';
import type { AddressChoice, AddressFieldSection } from '@/modules/messages/data/mail';
import { useSendNewMail } from '@/modules/messages/data/mail';
import type { MessageDraft, MessageTarget } from '@/modules/messages/data/messages';
import { useSendReply } from '@/modules/messages/data/messages';
import { fillClosing, summarizeClosing } from '@/modules/messages/lib/fillClosing';
import { formatMailboxName } from '@/modules/messages/lib/formatMailboxName';
import { FORMS_MAILBOX_ADDRESS } from '@/modules/messages/lib/formsMailbox';

// A mailbox a new mail can go from, with the names of the others who hold it ("Jij en Bram").
export type ComposerMailbox = {
	id: number;
	address: string;
	// Empty when only the member holds it.
	otherHolders: string[];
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
	// Called with the conversation a new mail started, once it is stored. Only with variant new.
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
	<FileTiles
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
			<Button
				variant="text-underline"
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
	// Whether the screen is a phone: the choice of a closing is then a sheet from the bottom instead of a menu.
	isPhone: boolean;
	// The closing of the mail.
	closing: ComposerClosingState;
};

// The closing under the text, or a text of this mail only. The closing that goes out is one grey line ("Groetjes, Yuki
// Tan · Dutch Anime Community", or "Geen afsluiting") that opens the choice of a closing: from the tablet up a menu at
// the line under the heading "Afsluiting van deze mail", each closing with what it says, then "Aanpassen in deze mail"
// and "Naar Afsluiting"; on a phone the same choice as a sheet from the bottom.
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

	const choice = closing.choice;
	const line = closing.closing ? toClosingLine(closing.closing) : CLOSING_LABELS[choice];
	const actions: MenuItem[] = [
		{
			label: 'Aanpassen in deze mail',
			icon: 'edit',
			onClick: closing.startChange,
		},
		{
			label: 'Naar Afsluiting',
			icon: 'arrow-right',
			url: CLOSING_URL,
		},
	];
	const choiceItems: MenuItem[] = closing.choices.map((other) => {
		const text = closing.texts[other];

		return {
			label: CLOSING_LABELS[other],
			icon: CLOSING_ICONS[other],
			description: text ? toClosingLine(text) : NO_CLOSING_TEXT,
		};
	});

	return (
		<Menu
			heading={CLOSING_HEADING}
			value={CLOSING_LABELS[choice]}
			items={choiceItems}
			actions={actions}
			triggerLabel={CLOSING_HEADING}
			isSheet={isPhone}
			onValueChange={(label) => {
				const picked = closing.choices.find((other) => CLOSING_LABELS[other] === label);

				if (picked) {
					closing.pick(picked);
				}
			}}
		>
			<Interactive
				className="message-composer-closing"
				ariaLabel={`${CLOSING_HEADING}: ${CLOSING_LABELS[choice]}`}
			>
				<Icon name="edit" />
				<span className="message-composer-closing-text">{line}</span>
			</Interactive>
		</Menu>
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
	isExpanded: boolean;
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
	isExpanded,
	isNew,
	onTextToolsSlot,
	fromLine,
	send,
	onAttach,
	onDiscard,
}: ComposerToolsProps) => (
	<div className="message-composer-tools">
		{isExpanded && onTextToolsSlot && (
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
		{isExpanded && fromLine && <p className="body is-caption message-composer-mailbox">vanaf {fromLine}</p>}
		{isExpanded && isNew && (
			<Interactive
				className="message-composer-tool"
				icon="trash"
				value="Mail weggooien"
				onClick={onDiscard}
			/>
		)}
		{isExpanded && send && <ComposerSend {...send} />}
	</div>
);

// The mail while it is written: who it goes to, its subject, text, files and closing, and the mailbox a new mail goes
// from; whether it is open and ready to send; and sending it. Aan is who the page gives until the member changes it. An
// answer is open once the focus was in it, or once anything in it is written or chosen, until it is sent; a new mail is
// always open. There are no drafts: once a mail is stored it is empty again, to who the page gives.
const useComposerDraft = ({
	variant,
	to: firstTo,
	target,
	mailboxes,
	onSent,
}: MessageComposerProps) => {
	const { own } = useDashboard();
	const closing = useComposerClosing(own);
	const sendReply = useSendReply();
	const sendNewMail = useSendNewMail();
	const [html, setHtml] = useState('');
	const [files, setFiles] = useState<File[]>([]);
	const [chosenAddresses, setChosenAddresses] = useState<Partial<Record<AddressRow, AddressChoice[]>>>({});
	const [shownRows, setShownRows] = useState<AddressRow[]>([]);
	const [subject, setSubject] = useState('');
	const [chosenMailbox, setChosenMailbox] = useState<ComposerMailbox>();
	const [hasFocused, setHasFocused] = useState(false);
	const isNew = variant === 'new';
	const mailbox = chosenMailbox ?? mailboxes?.[0];
	const addresses: Record<AddressRow, AddressChoice[]> = {
		to: chosenAddresses.to ?? firstTo,
		cc: chosenAddresses.cc ?? [],
		bcc: chosenAddresses.bcc ?? [],
	};
	const isWritten = html !== '' || files.length > 0 || subject !== '' || addresses.cc.length > 0 || addresses.bcc.length > 0;
	// A new mail needs a mailbox and a subject; an answer the form or conversation it answers.
	const hasWhereItGoes = isNew ? mailbox !== undefined && subject.trim() !== '' : target !== undefined;

	// The files picked go after the ones already chosen, unless together they are more than one mail may take.
	const addFiles = (picked: File[]) => {
		const nextFiles = [...files, ...picked];
		const problem = findFilesProblem(nextFiles);

		if (problem) {
			notify({
				type: 'error',
				title: problem,
			});
			return;
		}

		setFiles(nextFiles);
	};

	const empty = () => {
		setHtml('');
		setFiles([]);
		closing.reset();
		setChosenAddresses({});
		setShownRows([]);
		setSubject('');
		setHasFocused(false);
	};

	// Stores the mail: a new mail from the mailbox chosen, an answer in its form or conversation. When it fails the save
	// says so in a toast and the mail stays as written.
	const send = () => {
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
					empty();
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
			}, { onSuccess: empty });
		}
	};

	return {
		closing,
		html,
		setHtml,
		files,
		addFiles,
		removeFile: (removed: File) => setFiles(files.filter((file) => file !== removed)),
		addresses,
		changeAddresses: (row: AddressRow, value: AddressChoice[]) => setChosenAddresses({
			...chosenAddresses,
			[row]: value,
		}),
		shownRows,
		showRow: (row: AddressRow) => setShownRows([...shownRows, row]),
		subject,
		setSubject,
		mailbox,
		chooseMailbox: setChosenMailbox,
		isWritten,
		isExpanded: isNew || hasFocused || isWritten || closing.choice === 'changed' || shownRows.length > 0,
		canSend: html !== '' && addresses.to.length > 0 && !closing.isLoading && hasWhereItGoes,
		isSending: sendReply.isPending || sendNewMail.isPending,
		handleFocus: () => setHasFocused(true),
		send,
	};
};

/**
 * MessageComposer is a mail of DAC while it is written: who it goes to (Aan, Cc, Bcc), its text with the closing that
 * goes under it and its files, and "Versturen". As an answer it stands at the bottom of every open form and mail
 * conversation (MessageConversation), a rounded line until it gets the focus; as "Nieuwe mail" (MailPage) it also has
 * the mailbox it goes from and its subject.
 *
 * An answer is a rounded line until it is open (useComposerDraft), then a box; a new mail is that box from the start.
 * The text grows with what is typed, up to eight lines on a phone and a fifth of the screen's height on a wider screen
 * (an answer); past that it scrolls inside the box.
 */
const MessageComposer = (props: MessageComposerProps) => {
	const {
		variant = 'answer',
		mailboxAddress,
		mailboxes = [],
		addressSections,
		onClose,
		open = true,
	} = props;
	const draft = useComposerDraft(props);
	const isPhone = useMediaQuery(PHONE_QUERY);
	const fileInput = useRef<HTMLInputElement>(null);
	const [isDiscardOpen, setIsDiscardOpen] = useState(false);
	// The place in the bottom row where the text's bar stands: from the tablet up, and in a new mail on a phone too; an
	// answer on a phone has it on the keyboard.
	const [textToolsSlot, setTextToolsSlot] = useState<HTMLSpanElement | null>(null);
	const isNew = variant === 'new';
	const hasTextToolsSlot = !isPhone || isNew;
	// On a phone a new mail has "Versturen" in its heading, and its bottom row leaves out the mailbox it goes from.
	const isSendInHead = isPhone && isNew;
	const fromAddress = isNew ? draft.mailbox?.address : mailboxAddress;
	// The mailbox it goes from as the bottom row names it: in full from the tablet up while open, else in short.
	const fromLine = fromAddress && (isPhone || !draft.isExpanded) ? formatMailboxName(fromAddress) : fromAddress;

	// The input is emptied after each pick, so the same file can be picked again.
	const handleFilesPicked = (change: ChangeEvent<HTMLInputElement>) => {
		draft.addFiles([...(change.currentTarget.files ?? [])]);
		change.currentTarget.value = '';
	};

	// The cross and the bin of a new mail: at once when nothing is written, else after "Mail weggooien?".
	const handleDiscard = () => {
		if (draft.isWritten) {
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
		disabled: !draft.canSend,
		isPending: draft.isSending,
		onClick: draft.send,
	};

	return (
		<div
			className={classNames('message-composer', draft.isExpanded && 'is-expanded', isNew && 'is-new', !open && 'is-hidden')}
			onFocus={draft.handleFocus}
		>
			{isNew && (
				<ComposerHead
					isPhone={isPhone}
					send={send}
					onClose={handleDiscard}
				/>
			)}
			<div className="message-composer-box">
				{isNew && draft.mailbox && (
					<ComposerFrom
						mailboxes={mailboxes}
						mailbox={draft.mailbox}
						onChoose={draft.chooseMailbox}
					/>
				)}
				{draft.isExpanded && (
					<ComposerAddressRows
						isPhone={isPhone}
						addresses={draft.addresses}
						shownRows={draft.shownRows}
						sections={addressSections}
						onChange={draft.changeAddresses}
						onShowRow={draft.showRow}
					/>
				)}
				{isNew && (
					<ComposerSubject
						value={draft.subject}
						onValueChange={draft.setSubject}
					/>
				)}
				<RichTextField
					value={draft.html}
					onValueChange={draft.setHtml}
					ariaLabel={isNew ? 'Tekst van de mail' : `Antwoord aan ${draft.addresses.to[0]?.address ?? ''}`}
					placeholder={buildPlaceholder(variant, draft.addresses.to)}
					variant="plain"
					barTarget={hasTextToolsSlot ? textToolsSlot : undefined}
				/>
				{!draft.isExpanded && !isPhone && fromLine && <p className="body is-caption message-composer-mailbox">vanaf {fromLine}</p>}
				{draft.isExpanded && (
					<ComposerClosing
						isPhone={isPhone}
						closing={draft.closing}
					/>
				)}
				{draft.isExpanded && draft.files.length > 0 && (
					<ComposerFiles
						files={draft.files}
						onRemove={draft.removeFile}
					/>
				)}
				<ComposerTools
					isExpanded={draft.isExpanded}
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
					text={buildDiscardText(draft.addresses.to[0])}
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
