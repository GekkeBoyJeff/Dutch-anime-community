import { useRef, useState } from 'react';

import { PHONE_QUERY } from '@/design-system/breakpoints.mjs';
import { useDashboard } from '@/hooks/useDashboard';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { useOverlay } from '@/hooks/useOverlay';
import { classNames } from '@/lib/classNames';
import { formatFileSize } from '@/lib/formatFileSize';
import { formatList } from '@/lib/formatList';
import { notify } from '@/lib/notify';
import Button from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Title from '@/materials/basics/Title/Title';
import Menu from '@/materials/components/Menu/Menu';
import Modal from '@/materials/components/Modal/Modal';
import FileTiles from '@/materials/dashboard/FileTiles/FileTiles';
import RichTextField from '@/materials/forms/RichTextField/RichTextField';
import TextInput from '@/materials/forms/TextInput/TextInput';
import { openChosenFile } from '@/modules/messages/data/attachments';
import { useSendNewMail } from '@/modules/messages/data/mail';
import { useSendReply } from '@/modules/messages/data/messages';
import { formatMailboxName, FORMS_MAILBOX_ADDRESS } from '@/modules/messages/lib/describeMailbox';

import AddressField from './AddressField/AddressField';
import ComposerClosing, { useComposerClosing } from './ComposerClosing';

// The files a mail may take, the same as reply_to_message(), send_new_mail() and the bucket mail-answer-files allow: at
// most 10, each at most 10 MB, at most 20 MB together.
const MAX_FILES = 10;
const MAX_FILE_BYTES = 10 * 1024 * 1024;
const MAX_TOTAL_BYTES = 20 * 1024 * 1024;

// Why these files cannot go with one mail, in the words of the toast; undefined when they can.
const findFilesProblem = (files) => {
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

// The fields of who a mail goes to, and the word each one's row shows.
const ADDRESS_ROW_LABELS = {
	to: 'Aan',
	cc: 'Cc',
	bcc: 'Bcc',
};

const ADDRESS_ROWS = ['to', 'cc', 'bcc'];

// How many addresses Cc and Bcc each hold at most, as private.clean_mail_addresses() allows; Aan holds one.
const MAX_COPIES = 20;

// The grey text in the field while nothing is typed: whom an answer goes to ("Antwoord aan events@jaarbeurs.nl"); a new
// mail asks for its text.
const buildPlaceholder = (variant, to) => {
	if (variant === 'new') {
		return 'Schrijf je mail';
	}

	return to[0] ? `Antwoord aan ${to[0].address}` : 'Schrijf een antwoord';
};

// What "Mail weggooien?" says: who the mail was for, when anyone, and that throwing it away cannot be undone.
const buildDiscardText = (to) => {
	const recipient = to ? ` aan ${to.name ?? to.address}` : '';

	return `Je mail${recipient} is nog niet verstuurd. Weggooien kan niet terug.`;
};

// Who holds a mailbox, under it in "Versturen vanaf": "Jij", or "Jij en Bram"; the mailbox of the forms says that the
// answers to forms go from it too.
const formatHolders = (mailbox) => {
	const holders = formatList(['Jij', ...mailbox.otherHolders]);

	return mailbox.address === FORMS_MAILBOX_ADDRESS ? `${holders} · ook de antwoorden op formulieren` : holders;
};

// The addresses the other two fields hold, which one field shows grey with where they stand.
const findTaken = (addresses, own) => ADDRESS_ROWS
	.filter((row) => row !== own)
	.flatMap((row) => addresses[row].map((choice) => ({
		address: choice.address,
		text: `staat al bij ${ADDRESS_ROW_LABELS[row]}`,
	})));

// "Versturen", with the arrow before the word, or as a round button with the arrow alone.
const ComposerSend = ({
	// Whether it is the round button with only the arrow, at the end of an answer on a phone.
	isRound,
	// Whether it is off: nothing typed, nobody in Aan, no subject, or the closings still load.
	disabled,
	// Whether the files go up and the mail is stored.
	isPending,
	onClick,
}) => (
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

// The heading of a new mail with the cross that closes it, and on a phone "Versturen".
const ComposerHead = ({
	// Whether the screen is a phone: the cross then stands on the left, "Nieuwe mail" in the middle and "Versturen" on
	// the right; from the tablet up the cross stands on the right.
	isPhone,
	// "Versturen", on a phone.
	send,
	// Called when the cross is pressed.
	onClose,
}) => (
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

// The row "Van" of a new mail: the mailbox it goes from, and with more than one a menu "Versturen vanaf" with each and
// who holds it.
const ComposerFrom = ({
	// The mailboxes it can go from.
	mailboxes,
	// The one chosen.
	mailbox,
	// Called with the mailbox chosen.
	onChoose,
}) => (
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

// The rows Aan, Cc and Bcc. From the tablet up Cc and Bcc are buttons on the right of Aan until they add their row. An
// address that stands in another field is grey in the suggestions.
const ComposerAddressRows = ({
	// Whether the screen is a phone: Cc and Bcc are then always rows, an empty one with the grey "Toevoegen".
	isPhone,
	// The addresses of each field.
	addresses,
	// The rows Cc and Bcc that were added; Aan is always there.
	shownRows,
	// What the fields suggest while typing.
	sections,
	// Called with a field and its addresses after a change.
	onChange,
	// Called with Cc or Bcc when its button adds its row.
	onShowRow,
}) => {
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

// The bottom row of the box: the text's bar, the paperclip, the mailbox it goes from, the bin of a new mail and
// "Versturen". Below the tablet width the paperclip stands first.
const ComposerTools = ({
	// Whether the box is open: before that the row holds only the paperclip.
	isExpanded,
	// Whether it is a new mail, with the bin that throws it away.
	isNew,
	// Called with the place for the text's bar, once it is there; undefined where the bar stands on a phone's keyboard.
	onTextToolsSlot,
	// The mailbox it goes from, as the row names it; undefined where the row leaves it out.
	fromLine,
	// "Versturen"; undefined where it stands in the heading.
	send,
	// Opens the choice of files.
	onAttach,
	// Called by the bin.
	onDiscard,
}) => (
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
// always open. There are no drafts: once a mail is stored it is empty again, to who the page gives. It takes the props
// of MessageComposer.
const useComposerDraft = ({
	// Which of the two. Defaults to answer. 'answer' stands at the bottom of a conversation, a rounded line until it
	// gets the focus; 'new' is "Nieuwe mail": always open, with its heading, the mailbox it goes from and its subject,
	// and on a phone a page of its own over the dashboard's bars.
	variant,
	// Who it goes to at first: of an answer who the conversation is with, of a new mail who "Mail sturen" was for, or
	// none.
	to: firstTo,
	// The form or conversation an answer goes to. Defaults to none: a new mail, which starts a conversation of its own.
	target,
	// The mailboxes a new mail can go from: those the member holds. Defaults to none: an answer.
	mailboxes,
	// Called with the conversation a new mail started, once it is stored. Only with variant new.
	onSent,
}) => {
	const { own } = useDashboard();
	const closing = useComposerClosing(own);
	const sendReply = useSendReply();
	const sendNewMail = useSendNewMail();
	const [html, setHtml] = useState('');
	const [files, setFiles] = useState([]);
	const [chosenAddresses, setChosenAddresses] = useState({});
	const [shownRows, setShownRows] = useState([]);
	const [subject, setSubject] = useState('');
	const [chosenMailbox, setChosenMailbox] = useState();
	const [hasFocused, setHasFocused] = useState(false);
	const isNew = variant === 'new';
	const mailbox = chosenMailbox ?? mailboxes?.[0];
	const addresses = {
		to: chosenAddresses.to ?? firstTo,
		cc: chosenAddresses.cc ?? [],
		bcc: chosenAddresses.bcc ?? [],
	};
	const isWritten = html !== '' || files.length > 0 || subject !== '' || addresses.cc.length > 0 || addresses.bcc.length > 0;
	// A new mail needs a mailbox and a subject; an answer the form or conversation it answers.
	const hasWhereItGoes = isNew ? mailbox !== undefined && subject.trim() !== '' : target !== undefined;

	// The files picked go after the ones already chosen, unless together they are more than one mail may take.
	const addFiles = (picked) => {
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
		const draft = {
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
		removeFile: (removed) => setFiles(files.filter((file) => file !== removed)),
		addresses,
		changeAddresses: (row, value) => setChosenAddresses({
			...chosenAddresses,
			[row]: value,
		}),
		shownRows,
		showRow: (row) => setShownRows([...shownRows, row]),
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
const MessageComposer = (props) => {
	// useComposerDraft takes the same props and explains variant, to, target, mailboxes and onSent.
	const {
		variant = 'answer',
		// The address of the mailbox an answer goes from, which it names ("vanaf …"): a mail's, or contact@ for a form.
		// Defaults to none: a new mail, which has its own choice.
		mailboxAddress,
		mailboxes = [],
		// What the fields Aan, Cc and Bcc suggest while typing.
		addressSections,
		// Called when a new mail is closed without sending, after asking when something is written. Only with variant
		// new.
		onClose,
		// Whether a new mail is on screen; one closed with the back button stays as written, out of sight. Defaults to
		// true.
		open = true,
	} = props;
	const draft = useComposerDraft(props);
	const isPhone = useMediaQuery(PHONE_QUERY);
	const fileInput = useRef(null);
	const [isDiscardOpen, setIsDiscardOpen] = useState(false);
	// The place in the bottom row where the text's bar stands: from the tablet up, and in a new mail on a phone too; an
	// answer on a phone has it on the keyboard.
	const [textToolsSlot, setTextToolsSlot] = useState(null);
	const isNew = variant === 'new';
	const hasTextToolsSlot = !isPhone || isNew;
	// On a phone a new mail has "Versturen" in its heading, and its bottom row leaves out the mailbox it goes from.
	const isSendInHead = isPhone && isNew;
	const fromAddress = isNew ? draft.mailbox?.address : mailboxAddress;
	// The mailbox it goes from as the bottom row names it: in full from the tablet up while open, else in short.
	const fromLine = fromAddress && (isPhone || !draft.isExpanded) ? formatMailboxName(fromAddress) : fromAddress;

	// The input is emptied after each pick, so the same file can be picked again.
	const handleFilesPicked = (change) => {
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

	const send = {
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
					<div className="message-composer-row">
						<span className="body is-small message-composer-label">Onderwerp</span>
						<TextInput
							value={draft.subject}
							onValueChange={draft.setSubject}
							aria-label="Onderwerp"
							variant="plain"
						/>
					</div>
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
					<FileTiles
						items={draft.files.map((file, index) => ({
							key: `${index}-${file.name}`,
							name: file.name,
							sub: formatFileSize(file.size),
							onOpen: () => openChosenFile(file),
							onRemove: () => draft.removeFile(file),
						}))}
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
