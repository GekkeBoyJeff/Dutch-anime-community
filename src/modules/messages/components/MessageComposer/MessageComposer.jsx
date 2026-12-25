import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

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

// "Versturen", with the arrow before the word.
const ComposerSend = ({
	// Whether it is off: nothing typed, nobody in Aan, no subject, or the closings still load.
	disabled,
	// Whether the files go up and the mail is stored.
	isPending,
	onClick,
}) => (
	<Button
		value="Versturen"
		icon="send"
		iconPosition="start"
		size="small"
		disabled={disabled}
		isPending={isPending}
		onClick={onClick}
	/>
);

// The heading of the screen of a mail with the cross that closes it, and on a phone "Versturen".
const ComposerHead = ({
	// "Nieuwe mail", or "Antwoord" for an answer on a phone.
	heading,
	// Whether the screen is a phone: the cross then stands on the left, the heading in the middle and "Versturen" on the
	// right; from the tablet up the cross stands on the right.
	isPhone,
	// "Versturen", on a phone.
	send,
	// Called when the cross is pressed.
	onClose,
}) => (
	<div className="message-composer-head">
		<Button
			ariaLabel={`${heading} sluiten`}
			icon="close"
			variant="outline"
			onClick={onClose}
		/>
		<Title
			text={heading}
			size={isPhone ? 4 : 3}
			element="h2"
		/>
		{isPhone && <ComposerSend {...send} />}
	</div>
);

// The row "Van" of the screen of a mail: the mailbox it goes from as text, and for a new mail that can go from more than
// one mailbox a menu "Versturen vanaf" with each and who holds it.
const ComposerFrom = ({
	// The address of the mailbox it goes from.
	address,
	// The mailboxes to choose from; an answer has none, as it goes from the mailbox of its conversation.
	mailboxes,
	// Called with the mailbox chosen.
	onChoose,
}) => (
	<div className="message-composer-row">
		<span className="body is-small message-composer-label">Van</span>
		{mailboxes.length < 2 && <span className="body is-small message-composer-from">{address}</span>}
		{mailboxes.length > 1 && (
			<Menu
				heading="Versturen vanaf"
				caption="Alleen de mailboxen die je hebt"
				value={address}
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
					ariaLabel={`Versturen vanaf ${address}`}
				>
					{address}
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

// The bottom row of the box: the text's bar, the paperclip, the mailbox it goes from, the bin of a screen and
// "Versturen". Below the tablet width the paperclip stands first.
const ComposerTools = ({
	// Whether the box is open: before that the row holds only the paperclip.
	isExpanded,
	// Whether it is the screen of a mail, with the bin that throws it away.
	isScreen,
	// Called with the place for the text's bar, once it is there.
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
		{isExpanded && (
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
		{isExpanded && isScreen && (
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

// Draws the screen of a mail on a phone straight under <body>, and the composer anywhere else in its place. The place of
// the page in the dashboard (DashboardShell) is a layer of its own under the tab bar, so a screen drawn inside it would
// lie under the tab bar, which would cover its bottom row.
const ComposerPlace = ({
	// Whether it is the screen of a mail on a phone, which covers the whole dashboard.
	isOverlay,
	// The composer.
	children,
}) => (isOverlay ? createPortal(children, document.body) : children);

// The mail while it is written: who it goes to, its subject, text, files and closing, and the mailbox a new mail goes
// from; whether it is open and ready to send; and sending it. Aan is who the page gives until the member changes it. An
// answer is open once it is opened (openAnswer: the focus in its line, or "Antwoorden" on a phone), or once anything in
// it is written or chosen, until it is sent or thrown away (empty); a new mail is always open. There are no drafts:
// once a mail is stored it is empty again, to who the page gives. It takes the props of MessageComposer.
const useComposerDraft = ({
	// Which of the two: 'answer', at the bottom of a conversation, or 'new', "Nieuwe mail" (MessageComposer says how each
	// looks). Defaults to answer.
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
	const [isOpened, setIsOpened] = useState(false);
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
		setIsOpened(false);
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
		isExpanded: isNew || isOpened || isWritten || closing.choice === 'changed' || shownRows.length > 0,
		canSend: html !== '' && addresses.to.length > 0 && !closing.isLoading && hasWhereItGoes,
		isSending: sendReply.isPending || sendNewMail.isPending,
		openAnswer: () => setIsOpened(true),
		empty,
		send,
	};
};

/**
 * MessageComposer is a mail of DAC while it is written: who it goes to (Aan, Cc, Bcc), its text with the closing that
 * goes under it and its files, and "Versturen". As an answer it stands at the bottom of every open form and mail
 * conversation (MessageConversation): from the tablet up a rounded line until it gets the focus, on a phone the button
 * "Antwoorden"; as "Nieuwe mail" (MailPage) it also has the mailbox it goes from and its subject.
 *
 * The line opens into a box in its place (useComposerDraft). A new mail, and an answer on a phone once "Antwoorden" is
 * pressed, is the screen of a mail instead: its heading ("Nieuwe mail", or "Antwoord") with the cross, the row "Van"
 * (an answer's mailbox as fixed text, as it goes from the conversation's mailbox), Aan, Cc and Bcc, a new mail's
 * subject, the text and the bottom row with the bin; on a phone a page of its own over the dashboard with "Versturen"
 * in its heading, from the tablet up a card in the place of the conversation. The text grows with what is typed, up to
 * a fifth of the screen's height in the box of an answer; past that it scrolls inside the box. While it is being sent
 * it stays open.
 */
const MessageComposer = (props) => {
	// useComposerDraft takes the same props and explains variant, to, target, mailboxes and onSent.
	const {
		variant = 'answer',
		// The address of the mailbox an answer goes from, which it names ("vanaf …" in its box, "Van" on the screen of a
		// phone): a mail's, or contact@ for a form. Defaults to none: a new mail, which has its own choice.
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
	// The place in the bottom row where the text's bar stands.
	const [textToolsSlot, setTextToolsSlot] = useState(null);
	const isNew = variant === 'new';
	// On a phone an open answer is the same screen as a new mail; from the tablet up it opens in its place.
	const isScreen = isNew || (isPhone && draft.isExpanded);
	const isOverlay = isPhone && isScreen;
	const isAnswerScreen = isOverlay && !isNew;
	const screen = useRef(null);
	const answerButtonPlace = useRef(null);
	const wasAnswerScreen = useRef(false);
	const fromAddress = isNew ? draft.mailbox?.address : mailboxAddress;
	// The mailbox it goes from, after "vanaf": in short in the closed line, in full in the bottom row of the open box. A
	// phone shows neither, as its screen has the row "Van".
	const fromLine = fromAddress && !draft.isExpanded ? formatMailboxName(fromAddress) : fromAddress;

	// The input is emptied after each pick, so the same file can be picked again.
	const handleFilesPicked = (change) => {
		draft.addFiles([...(change.currentTarget.files ?? [])]);
		change.currentTarget.value = '';
	};

	// Throws the mail away: a new mail is closed, an answer is empty again (on a phone the button "Antwoorden" once more).
	const throwAway = () => {
		if (isNew) {
			onClose?.();
			return;
		}

		draft.empty();
	};

	// The cross and the bin of a screen: at once when nothing is written, else after "Mail weggooien?". While the mail is
	// being sent the screen stays open, so a send that fails keeps the mail as written, and a new mail that is stored
	// opens the conversation it started (the call after its save only runs while the screen is drawn).
	const handleDiscard = () => {
		if (draft.isSending) {
			return;
		}

		if (draft.isWritten) {
			setIsDiscardOpen(true);
			return;
		}

		throwAway();
	};

	// On a phone the screen is a page of its own over the dashboard: the page behind it stands still, and Escape does what
	// the cross does.
	useOverlay(isOverlay && open, handleDiscard);

	// On a phone "Antwoorden" leaves the page while the screen of the answer is open, which would leave the focus on
	// <body>: the screen opens with the focus in its text, and once it closes (the cross, the bin, Escape or a send) the
	// focus goes back to "Antwoorden".
	useEffect(() => {
		if (isAnswerScreen) {
			screen.current?.querySelector('[role="textbox"]')?.focus();
		} else if (wasAnswerScreen.current) {
			answerButtonPlace.current?.querySelector('button')?.focus();
		}

		wasAnswerScreen.current = isAnswerScreen;
	}, [isAnswerScreen]);

	const send = {
		disabled: !draft.canSend,
		isPending: draft.isSending,
		onClick: draft.send,
	};

	if (isPhone && !isScreen) {
		return (
			<div
				ref={answerButtonPlace}
				className="message-composer"
			>
				<Button
					value="Antwoorden"
					icon="reply"
					isWide
					onClick={draft.openAnswer}
				/>
			</div>
		);
	}

	return (
		<ComposerPlace isOverlay={isOverlay}>
			<div
				ref={screen}
				className={classNames('message-composer', draft.isExpanded && 'is-expanded', isScreen && 'is-screen', !open && 'is-hidden')}
				onFocus={draft.openAnswer}
			>
				{isScreen && (
					<ComposerHead
						heading={isNew ? 'Nieuwe mail' : 'Antwoord'}
						isPhone={isPhone}
						send={send}
						onClose={handleDiscard}
					/>
				)}
				<div className="message-composer-box">
					{isScreen && fromAddress && (
						<ComposerFrom
							address={fromAddress}
							mailboxes={mailboxes}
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
						barTarget={textToolsSlot}
					/>
					{!draft.isExpanded && fromLine && <p className="body is-caption message-composer-mailbox">vanaf {fromLine}</p>}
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
						isScreen={isScreen}
						onTextToolsSlot={setTextToolsSlot}
						fromLine={isPhone ? undefined : fromLine}
						send={isPhone ? undefined : send}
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
				{isScreen && (
					<Modal
						open={isDiscardOpen}
						title="Mail weggooien?"
						text={buildDiscardText(draft.addresses.to[0])}
						variant="danger"
						confirmLabel="Weggooien"
						cancelLabel="Verder schrijven"
						onConfirm={() => {
							setIsDiscardOpen(false);
							throwAway();
						}}
						onClose={() => setIsDiscardOpen(false)}
					/>
				)}
			</div>
		</ComposerPlace>
	);
};

export default MessageComposer;
