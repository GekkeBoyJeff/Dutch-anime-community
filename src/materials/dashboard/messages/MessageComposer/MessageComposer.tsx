// MessageComposer is a mail of DAC while it is written: who it goes to (Aan, Cc, Bcc), its text with its files and the
// closing that goes under it, and "Versturen". As an answer it stands at the bottom of every open form and mail
// conversation (MessageConversation), one line until something is typed; as "Nieuwe mail" (MailPage) it also has the
// mailbox it goes from and its subject.

import { useQuery } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import type { ChangeEvent } from 'react';

import { closingsQuery } from '@/data/messages/closings';
import { openChosenFile } from '@/data/messages/openAttachment';
import { PHONE_QUERY } from '@/design-system/breakpoints.mjs';
import { useDashboard } from '@/hooks/useDashboard';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { classNames } from '@/lib/classNames';
import { formatFileSize } from '@/lib/formatFileSize';
import { formatList } from '@/lib/formatList';
import { CLOSING_URL } from '@/lib/messages/buildMessageUrls';
import { fillClosing, summarizeClosing } from '@/lib/messages/fillClosing';
import { formatMailboxName } from '@/lib/messages/formatMailboxName';
import { notify } from '@/lib/notify';
import Button from '@/materials/basics/Button/Button';
import Content from '@/materials/basics/Content/Content';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';
import Title from '@/materials/basics/Title/Title';
import Menu from '@/materials/components/Menu/Menu';
import type { MenuItem } from '@/materials/components/Menu/Menu';
import Modal from '@/materials/components/Modal/Modal';
import AddressField from '@/materials/dashboard/AddressField/AddressField';
import type { AddressChoice, AddressFieldSection, AddressFieldTaken } from '@/materials/dashboard/AddressField/AddressField';
import FileList from '@/materials/dashboard/FileList/FileList';
import RichTextField from '@/materials/forms/RichTextField/RichTextField';
import TextInput from '@/materials/forms/TextInput/TextInput';

// A mailbox a new mail can go from, with the names of the others who hold it ("Jij en Bram").
export type ComposerMailbox = {
	id: number;
	address: string;
	// Empty when only the member holds it.
	otherHolders: string[];
};

// The mail as "Versturen" hands it over.
export type MessageDraft = {
	// The mailbox it goes from: for a new mail the one chosen, for an answer its conversation's. Undefined for a form.
	mailboxId?: number;
	to: string;
	cc: string[];
	bcc: string[];
	// Empty for an answer, which keeps the subject of its conversation.
	subject: string;
	html: string;
	closing: string | null;
	files: File[];
};

// 'answer' stands at the bottom of a conversation, one line until something is typed; 'new' is "Nieuwe mail": always
// open, with its heading, the mailbox it goes from and its subject.
export type MessageComposerVariant = 'answer' | 'new';

export type MessageComposerProps = {
	// Which of the two (see MessageComposerVariant). Defaults to answer.
	variant?: MessageComposerVariant;
	// Who it goes to at first: of an answer who the conversation is with, of a new mail who "Mail sturen" was for, or
	// none.
	to: AddressChoice[];
	// The address of the mailbox an answer goes from, which it names ("vanaf …"). Defaults to none: a form, which goes
	// from contact@, or a new mail.
	mailboxAddress?: string;
	// The mailboxes a new mail can go from: those the member holds. Defaults to none: an answer.
	mailboxes?: ComposerMailbox[];
	// What the fields Aan, Cc and Bcc suggest while typing.
	addressSections: AddressFieldSection[];
	// Called with the mail on "Versturen"; once its promise resolves the composer empties, when it fails the mail stays.
	onSend: (draft: MessageDraft) => Promise<unknown>;
	// Called when a new mail is closed without sending, after asking when something is written. Only with variant new.
	onClose?: () => void;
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

// The heading of the choice of a closing, and the name of its button for a screen reader.
const CLOSING_HEADING = 'Afsluiting van deze mail';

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

// The picture with DAC's leaves and name on yellow, which is always under a closing, as mail-sync sends it: at its size
// in the mail, or smaller where the space is narrower.
const ComposerClosingBanner = () => (
	<Media
		variant="plain"
		src="/media/mail-banner.png"
		alt="Dutch Anime Community"
		size={349}
		// Media has no ratio of this picture's shape, 349 by 80: the stylesheet gives it that shape, and fit shows all of it.
		ratio="3by1"
		mode="fit"
	/>
);

type ComposerFilesProps = {
	// The files chosen for the mail.
	files: File[];
	// Called with a file to take out.
	onRemove: (file: File) => void;
};

// The files chosen for the mail, each with "Weghalen" in its ⋯ menu.
const ComposerFiles = ({
	files,
	onRemove,
}: ComposerFilesProps) => (
	<FileList
		items={files.map((file, index) => ({
			key: `${index}-${file.name}`,
			name: file.name,
			sub: formatFileSize(file.size),
			onOpen: () => openChosenFile(file),
			actions: [
				{
					label: 'Weghalen',
					icon: 'trash',
					isDanger: true,
					onClick: () => onRemove(file),
				},
			],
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

// A closing changed in this mail only, to type in place under the text, with "Terugzetten", and under it the picture
// with DAC's leaves and name.
const ChangedClosing = ({
	value,
	onValueChange,
	onReset,
}: ChangedClosingProps) => (
	<div className="message-composer-changed">
		<p className="body is-small message-composer-changed-head">
			<Icon name="edit" />
			Alleen in deze mail
			<Button
				value="Terugzetten"
				variant="text"
				onClick={onReset}
			/>
		</p>
		<RichTextField
			value={value}
			onValueChange={onValueChange}
			ariaLabel={CLOSING_HEADING}
			variant="plain"
		/>
		<ComposerClosingBanner />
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
				<ComposerClosingBanner />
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
	// The closings the member may pick.
	choices: PickableClosing[];
	// Called with the closing picked.
	onPick: (choice: PickableClosing) => void;
	// Makes the closing a text of this mail only.
	onChange: () => void;
};

// The closing that goes out as one grey line ("Groetjes, Yuki Tan · Dutch Anime Community", or "Geen afsluiting"),
// which opens the choice of a closing under the heading "Afsluiting van deze mail": the closings to pick, then
// "Aanpassen in deze mail" and "Naar Afsluiting". From the tablet up the choice is a menu under the line, on a phone a
// sheet from the bottom.
const ComposerClosingPicker = ({
	isPhone,
	choice,
	closing,
	choices,
	onPick,
	onChange,
}: ComposerClosingPickerProps) => {
	const [isSheetOpen, setIsSheetOpen] = useState(false);
	const line = closing ? summarizeClosing(closing).replace('\n', ' ') : CLOSING_LABELS[choice];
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
			icon: 'sliders',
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
					<Icon name="chevron-down" />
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
			items={choices.map((other) => ({ label: CLOSING_LABELS[other] }))}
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
				<Icon name="chevron-down" />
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

// The grey text in the field while nothing is typed: whom the answer goes to, and on a phone the mailbox of a mail in
// short, which a wider screen shows beside the field ("Antwoord aan Mark, vanaf info@"). A new mail asks for its text.
const buildPlaceholder = (variant: MessageComposerVariant, to: AddressChoice[], mailboxAddress: string | undefined, isPhone: boolean): string => {
	const firstName = to[0]?.name?.trim().split(/\s+/)[0];

	if (variant === 'new') {
		return 'Schrijf je mail';
	}

	if (!firstName) {
		return 'Schrijf een antwoord';
	}

	if (!isPhone) {
		return `Schrijf een antwoord aan ${firstName}`;
	}

	return mailboxAddress ? `Antwoord aan ${firstName}, vanaf ${formatMailboxName(mailboxAddress)}` : `Antwoord aan ${firstName}`;
};

// Who holds a mailbox, under it in "Versturen vanaf": "Jij", or "Jij en Bram".
const formatHolders = (mailbox: ComposerMailbox): string => formatList(['Jij', ...mailbox.otherHolders]);

// The addresses the other two fields hold, which one field shows grey with where they stand.
const findTaken = (addresses: Record<AddressRow, AddressChoice[]>, own: AddressRow): AddressFieldTaken[] => ADDRESS_ROWS
	.filter((row) => row !== own)
	.flatMap((row) => addresses[row].map((choice) => ({
		address: choice.address,
		text: `staat al bij ${ADDRESS_ROW_LABELS[row]}`,
	})));

type ComposerHeadProps = {
	// Called when the cross is pressed.
	onClose: () => void;
};

// The heading of a new mail, with the cross that closes it.
const ComposerHead = ({ onClose }: ComposerHeadProps) => (
	<div className="message-composer-head">
		<Title
			text="Nieuwe mail"
			size={4}
			element="h2"
		/>
		<Button
			ariaLabel="Nieuwe mail sluiten"
			icon="close"
			variant="outline"
			onClick={onClose}
		/>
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
		{mailboxes.length === 1 && <span className="body is-small">{mailbox.address}</span>}
		{mailboxes.length > 1 && (
			<Menu
				heading="Versturen vanaf"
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

// The rows Aan, and Cc and Bcc once added with their buttons on the right of Aan. An address that stands in another
// field is grey in the suggestions.
const ComposerAddressRows = ({
	addresses,
	shownRows,
	sections,
	onChange,
	onShowRow,
}: ComposerAddressRowsProps) => ADDRESS_ROWS
	.filter((row) => row === 'to' || shownRows.includes(row))
	.map((row) => (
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
			/>
			{row === 'to' && ADDRESS_ROWS.filter((other) => other !== 'to' && !shownRows.includes(other)).map((other) => (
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

// As an answer it is one line at rest: the grey text, the mailbox it goes from (on a phone in the grey text) and a
// paperclip; on a phone a round field. Typing, a file or a closing changed in this mail open it into a box: on top the
// row Aan, with Cc and Bcc on its right to add their rows; then the text, the chosen files, the closing changed in
// place, the closing as one grey line, and under it the paperclip and "Versturen"; on a phone the closing line stands in
// that row, with a round send button. A new mail is that box from the start, with its heading and a cross above it, and
// the rows Van and Onderwerp; a bin beside "Versturen" throws it away too. Closing it asks first when something is
// written: there are no drafts. The text starts three lines tall and grows with what is typed, up to eight lines on a
// phone and a fifth of the screen's height on a wider screen (an answer); past that it scrolls inside the box. While
// the box is open, bold, italic and a link stand at the start of the bottom row (RichTextField's bar; on a phone it
// stands above selected words and on the keyboard), and ⌘B and ⌘I work too. The closing is the one chosen on
// "Berichten › Afsluiting" until the member picks another for this mail. "Versturen" is off
// while nothing is typed, nobody is in Aan, a new mail has no subject or no mailbox, or the closings still load, and
// shows a spinner while the files go up and the mail is stored; when the closings did not load, the mail goes without
// one. Aan is who the page gives until the member changes it.
const MessageComposer = ({
	variant = 'answer',
	to: firstTo,
	mailboxAddress,
	mailboxes = [],
	addressSections,
	onSend,
	onClose,
}: MessageComposerProps) => {
	const { own } = useDashboard();
	const isPhone = useMediaQuery(PHONE_QUERY);
	const closings = useQuery(closingsQuery(own.isWebDeveloper));
	const fileInput = useRef<HTMLInputElement>(null);
	const [html, setHtml] = useState('');
	const [files, setFiles] = useState<File[]>([]);
	const [chosenClosing, setChosenClosing] = useState<ComposerClosingChoice>();
	const [changedClosing, setChangedClosing] = useState('');
	const [chosenAddresses, setChosenAddresses] = useState<Partial<Record<AddressRow, AddressChoice[]>>>({});
	const [shownRows, setShownRows] = useState<AddressRow[]>([]);
	const [subject, setSubject] = useState('');
	const [chosenMailbox, setChosenMailbox] = useState<ComposerMailbox>();
	const [isSending, setIsSending] = useState(false);
	const [isDiscardOpen, setIsDiscardOpen] = useState(false);
	// The place in the bottom row where the text's bar stands, from the tablet up; on a phone it stands on the keyboard.
	const [textToolsSlot, setTextToolsSlot] = useState<HTMLSpanElement | null>(null);
	const isNew = variant === 'new';
	const mailbox = chosenMailbox ?? mailboxes[0];
	const fromAddress = isNew ? mailbox?.address : mailboxAddress;
	const addresses: Record<AddressRow, AddressChoice[]> = {
		to: chosenAddresses.to ?? firstTo,
		cc: chosenAddresses.cc ?? [],
		bcc: chosenAddresses.bcc ?? [],
	};

	// The closings with the member's name in place of {name}; while they load or when they did not, none.
	const everyoneClosing = closings.data ? fillClosing(closings.data.everyone, own.name) : null;
	const ownClosing = closings.data?.own ? fillClosing(closings.data.own.body, own.name) : null;
	// "Mijn eigen" only for a member who wrote one.
	const pickableChoices: PickableClosing[] = ownClosing ? ['everyone', 'own', 'none'] : ['everyone', 'none'];
	// Until the member chooses, the closing they chose on "Berichten › Afsluiting".
	const closingChoice = chosenClosing ?? (closings.data?.own?.is_used ? 'own' : 'everyone');
	const isOpen = isNew || html !== '' || files.length > 0 || closingChoice === 'changed' || shownRows.length > 0;
	const isWritten = html !== '' || files.length > 0 || subject !== '' || addresses.cc.length > 0 || addresses.bcc.length > 0;
	const isNewComplete = mailbox !== undefined && subject.trim() !== '';
	const canSend = html !== '' && addresses.to.length > 0 && !closings.isPending && (!isNew || isNewComplete);

	// The closing that goes out under this mail, as it goes out.
	const findClosing = (): string | null => {
		if (closingChoice === 'none') {
			return null;
		}

		if (closingChoice === 'changed') {
			return changedClosing || null;
		}

		return closingChoice === 'own' ? ownClosing : everyoneClosing;
	};

	const closing = findClosing();

	// Back to the closing chosen on "Berichten › Afsluiting".
	const handleResetClosing = () => {
		setChosenClosing(undefined);
		setChangedClosing('');
	};

	// The closing that goes out now becomes a text of this mail only, to change in place.
	const handleChangeClosing = () => {
		setChangedClosing(closing ?? everyoneClosing ?? '');
		setChosenClosing('changed');
	};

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

	// Back to the start: empty, to who the page gives.
	const handleEmpty = () => {
		setHtml('');
		setFiles([]);
		handleResetClosing();
		setChosenAddresses({});
		setShownRows([]);
		setSubject('');
	};

	// The save says in a toast when it failed; the mail then stays as it was written.
	const handleSend = async () => {
		setIsSending(true);

		try {
			await onSend({
				mailboxId: isNew ? mailbox?.id : undefined,
				to: addresses.to[0]?.address ?? '',
				cc: addresses.cc.map((choice) => choice.address),
				bcc: addresses.bcc.map((choice) => choice.address),
				subject: subject.trim(),
				html,
				closing,
				files,
			});
			handleEmpty();
		} catch {
			// useSave already said it did not go.
		} finally {
			setIsSending(false);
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

	return (
		<div className={classNames('message-composer', isOpen && 'is-open', isNew && 'is-new')}>
			{isNew && <ComposerHead onClose={handleDiscard} />}
			{isNew && mailbox && (
				<ComposerFrom
					mailboxes={mailboxes}
					mailbox={mailbox}
					onChoose={setChosenMailbox}
				/>
			)}
			{isOpen && (
				<ComposerAddressRows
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
				placeholder={buildPlaceholder(variant, addresses.to, fromAddress, isPhone)}
				variant="plain"
				barTarget={isPhone ? undefined : textToolsSlot}
			/>
			{!isOpen && !isPhone && fromAddress && <p className="body is-caption message-composer-mailbox">vanaf {fromAddress}</p>}
			{!isOpen && (
				<Interactive
					className="message-composer-tool"
					icon="paperclip"
					value="Bijlage toevoegen"
					onClick={() => fileInput.current?.click()}
				/>
			)}
			{isOpen && files.length > 0 && (
				<ComposerFiles
					files={files}
					onRemove={(removed) => setFiles(files.filter((file) => file !== removed))}
				/>
			)}
			{isOpen && closingChoice === 'changed' && (
				<ChangedClosing
					value={changedClosing}
					onValueChange={setChangedClosing}
					onReset={handleResetClosing}
				/>
			)}
			{isOpen && !isPhone && closingChoice !== 'changed' && (
				<ComposerClosingPicker
					isPhone={false}
					choice={closingChoice}
					closing={closing}
					choices={pickableChoices}
					onPick={setChosenClosing}
					onChange={handleChangeClosing}
				/>
			)}
			{isOpen && (
				<div className="message-composer-tools">
					{isPhone && closingChoice !== 'changed' && (
						<ComposerClosingPicker
							isPhone
							choice={closingChoice}
							closing={closing}
							choices={pickableChoices}
							onPick={setChosenClosing}
							onChange={handleChangeClosing}
						/>
					)}
					{!isPhone && (
						<span
							ref={setTextToolsSlot}
							className="message-composer-text-tools"
						/>
					)}
					<Interactive
						className="message-composer-tool"
						icon="paperclip"
						value="Bijlage toevoegen"
						onClick={() => fileInput.current?.click()}
					/>
					{!isPhone && fromAddress && <p className="body is-caption message-composer-mailbox">vanaf {fromAddress}</p>}
					{isNew && (
						<Interactive
							className="message-composer-tool"
							icon="trash"
							value="Mail weggooien"
							onClick={handleDiscard}
						/>
					)}
					<Button
						value={isPhone ? undefined : 'Versturen'}
						ariaLabel="Versturen"
						icon="send"
						iconPosition="end"
						size={isPhone ? undefined : 'small'}
						disabled={!canSend}
						isPending={isSending}
						onClick={handleSend}
					/>
				</div>
			)}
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
					text={`Je mail${addresses.to[0] ? ` aan ${addresses.to[0].name ?? addresses.to[0].address}` : ''} is nog niet verstuurd. Weggooien kan niet terug.`}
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
