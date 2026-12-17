// MessageAnswerField is the answer to an open conversation in "Berichten" while it is written: one line that asks for it
// until something is typed, then a box with the text, its files and the closing that goes under it; "Versturen" sends
// it. MessageConversation shows it at the bottom of every open form and mail conversation.

import { useQuery } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import type { ChangeEvent } from 'react';

import { closingsQuery } from '@/data/messages/closings';
import type { MessageTarget } from '@/data/messages/messages';
import { useSendReply } from '@/data/messages/messages';
import { openChosenFile } from '@/data/messages/openAttachment';
import { PHONE_QUERY } from '@/design-system/breakpoints.mjs';
import { useDashboard } from '@/hooks/useDashboard';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { classNames } from '@/lib/classNames';
import { formatFileSize } from '@/lib/formatFileSize';
import { CLOSING_URL } from '@/lib/messages/buildMessageUrls';
import { fillClosing, summarizeClosing } from '@/lib/messages/fillClosing';
import { formatMailboxName } from '@/lib/messages/formatMailboxName';
import { notify } from '@/lib/notify';
import Button from '@/materials/basics/Button/Button';
import Content from '@/materials/basics/Content/Content';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';
import Menu from '@/materials/components/Menu/Menu';
import type { MenuItem } from '@/materials/components/Menu/Menu';
import Modal from '@/materials/components/Modal/Modal';
import FileList from '@/materials/dashboard/FileList/FileList';
import RichTextField from '@/materials/forms/RichTextField/RichTextField';

export type MessageAnswerFieldProps = {
	// What the answer goes to.
	target: MessageTarget;
	// The address the answer goes to, which a screen reader reads out as the field's name.
	contactAddress: string;
	// The name of who the answer goes to: the field asks to write to their first name. Defaults to none.
	contactName?: string;
	// The address of the mailbox a mail is answered from, after "vanaf" while nothing is typed. Defaults to none: a form,
	// which is always answered from contact@.
	mailboxAddress?: string;
};

// The closings the member picks from the choice of a closing: DAC's, their own, or none.
type PickableClosing = 'everyone' | 'own' | 'none';

// Which closing goes under this answer: one picked, or one changed in this mail only.
type AnswerClosingChoice = PickableClosing | 'changed';

// What the choice of a closing calls each closing.
const CLOSING_LABELS: Record<PickableClosing, string> = {
	everyone: 'Die van DAC',
	own: 'Mijn eigen',
	none: 'Geen afsluiting',
};

// The heading of the choice of a closing, and the name of its button for a screen reader.
const CLOSING_HEADING = 'Afsluiting van dit antwoord';

// The files an answer may take, the same as reply_to_message() and the bucket mail-answer-files allow: at most 10, each
// at most 10 MB, at most 20 MB together.
const MAX_FILES = 10;
const MAX_FILE_BYTES = 10 * 1024 * 1024;
const MAX_TOTAL_BYTES = 20 * 1024 * 1024;

// Why these files cannot go with one answer, in the words of the toast; undefined when they can.
const findFilesProblem = (files: File[]): string | undefined => {
	const tooLarge = files.find((file) => file.size > MAX_FILE_BYTES);
	let totalBytes = 0;

	for (const file of files) {
		totalBytes += file.size;
	}

	if (files.length > MAX_FILES) {
		return `Een antwoord heeft hoogstens ${MAX_FILES} bestanden.`;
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
const AnswerClosingBanner = () => (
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

type AnswerFilesProps = {
	// The files chosen for the answer.
	files: File[];
	// Called with a file to take out.
	onRemove: (file: File) => void;
};

// The files chosen for the answer, each with "Weghalen" in its ⋯ menu.
const AnswerFiles = ({
	files,
	onRemove,
}: AnswerFilesProps) => (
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

// A closing changed in this mail only, to type in place under the answer, with "Terugzetten", and under it the picture
// with DAC's leaves and name.
const ChangedClosing = ({
	value,
	onValueChange,
	onReset,
}: ChangedClosingProps) => (
	<div className="message-answer-field-changed">
		<p className="body is-small message-answer-field-changed-head">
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
		<AnswerClosingBanner />
	</div>
);

type AnswerClosingSheetProps = {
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
const AnswerClosingSheet = ({
	open,
	choice,
	closing,
	otherChoices,
	onPick,
	actions,
	onClose,
}: AnswerClosingSheetProps) => (
	<Modal
		open={open}
		title={CLOSING_HEADING}
		text={CLOSING_LABELS[choice]}
		className="message-answer-field-sheet"
		onClose={onClose}
	>
		{closing && (
			<div className="message-answer-field-sheet-closing">
				<Content
					value={closing}
					size="small"
				/>
				<AnswerClosingBanner />
			</div>
		)}
		<div className="message-answer-field-sheet-actions">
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

type AnswerClosingPickerProps = {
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
// which opens the choice of a closing under the heading "Afsluiting van dit antwoord": the closings to pick, then
// "Aanpassen in deze mail" and "Naar Afsluiting". From the tablet up the choice is a menu under the line, on a phone a
// sheet from the bottom.
const AnswerClosingPicker = ({
	isPhone,
	choice,
	closing,
	choices,
	onPick,
	onChange,
}: AnswerClosingPickerProps) => {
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
					className="message-answer-field-closing"
					ariaLabel={ariaLabel}
					ariaExpanded={isSheetOpen}
					onClick={() => setIsSheetOpen(true)}
				>
					<Icon name="edit" />
					<span className="message-answer-field-closing-text">{line}</span>
					<Icon name="chevron-down" />
				</Interactive>
				<AnswerClosingSheet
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
				className="message-answer-field-closing"
				ariaLabel={ariaLabel}
			>
				<Icon name="edit" />
				<span className="message-answer-field-closing-text">{line}</span>
				<Icon name="chevron-down" />
			</Interactive>
		</Menu>
	);
};

// The grey text in the field while nothing is typed: whom the answer goes to, and on a phone the mailbox of a mail in
// short, which a wider screen shows beside the field ("Antwoord aan Mark, vanaf info@").
const buildAnswerPlaceholder = (contactName: string | undefined, mailboxAddress: string | undefined, isPhone: boolean): string => {
	const firstName = contactName?.trim().split(/\s+/)[0];

	if (!firstName) {
		return 'Schrijf een antwoord';
	}

	if (!isPhone) {
		return `Schrijf een antwoord aan ${firstName}`;
	}

	return mailboxAddress ? `Antwoord aan ${firstName}, vanaf ${formatMailboxName(mailboxAddress)}` : `Antwoord aan ${firstName}`;
};

// At rest the field is one line: the grey text, for a mail the mailbox it goes out from (on a phone in the grey text),
// and a paperclip; on a phone a round field. Typing, a file or a closing changed in this mail open it into a box: the
// text, the chosen files, the closing changed in place, the closing as one grey line, and under it the paperclip and
// "Versturen"; on a phone the closing line stands in that row, with a round send button. The text starts three lines
// tall and grows with what is typed, up to eight lines on a phone (less on a short screen, such as one a keyboard
// shortens) and a fifth of the screen's height on a wider screen; past that it scrolls inside the box, so the files,
// the closing and "Versturen" stay in view. The text stays the same element, so typing goes on without a break; while
// words are selected, a bar with bold, italic and a link stands above them (RichTextField), and the keyboard's ⌘B and
// ⌘I work too. The closing is the one chosen on "Berichten › Afsluiting" until the member picks another for this
// answer. "Versturen" is off while nothing is typed or the closings still load, and shows a spinner while the files go
// up and the answer is stored; when the closings did not load, the answer goes without one. Once it is stored the field
// empties back to one line, and the conversation shows the answer as a bubble.
const MessageAnswerField = ({
	target,
	contactAddress,
	contactName,
	mailboxAddress,
}: MessageAnswerFieldProps) => {
	const { own } = useDashboard();
	const isPhone = useMediaQuery(PHONE_QUERY);
	const closings = useQuery(closingsQuery(own.isWebDeveloper));
	const sendReply = useSendReply();
	const fileInput = useRef<HTMLInputElement>(null);
	const [html, setHtml] = useState('');
	const [files, setFiles] = useState<File[]>([]);
	const [chosenClosing, setChosenClosing] = useState<AnswerClosingChoice>();
	const [changedClosing, setChangedClosing] = useState('');

	// The closings with the member's name in place of {name}; while they load or when they did not, none.
	const everyoneClosing = closings.data ? fillClosing(closings.data.everyone, own.name) : null;
	const ownClosing = closings.data?.own ? fillClosing(closings.data.own.body, own.name) : null;
	// "Mijn eigen" only for a member who wrote one.
	const pickableChoices: PickableClosing[] = ownClosing ? ['everyone', 'own', 'none'] : ['everyone', 'none'];
	// Until the member chooses, the closing they chose on "Berichten › Afsluiting".
	const closingChoice = chosenClosing ?? (closings.data?.own?.is_used ? 'own' : 'everyone');
	const isOpen = html !== '' || files.length > 0 || closingChoice === 'changed';

	// The closing that goes out under this answer, as it goes out.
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

	const handleSend = () => sendReply.mutate({
		target,
		ownMemberId: own.id,
		html,
		closing,
		files,
	}, {
		onSuccess: () => {
			setHtml('');
			setFiles([]);
			handleResetClosing();
		},
	});

	return (
		<div className={classNames('message-answer-field', isOpen && 'is-open')}>
			<RichTextField
				value={html}
				onValueChange={setHtml}
				ariaLabel={`Antwoord aan ${contactAddress}`}
				placeholder={buildAnswerPlaceholder(contactName, mailboxAddress, isPhone)}
				variant="plain"
			/>
			{!isOpen && !isPhone && mailboxAddress && <p className="body is-caption message-answer-field-mailbox">vanaf {mailboxAddress}</p>}
			{!isOpen && (
				<Interactive
					className="message-answer-field-attach"
					icon="paperclip"
					value="Bijlage toevoegen"
					onClick={() => fileInput.current?.click()}
				/>
			)}
			{isOpen && files.length > 0 && (
				<AnswerFiles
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
				<AnswerClosingPicker
					isPhone={false}
					choice={closingChoice}
					closing={closing}
					choices={pickableChoices}
					onPick={setChosenClosing}
					onChange={handleChangeClosing}
				/>
			)}
			{isOpen && (
				<div className="message-answer-field-tools">
					{isPhone && closingChoice !== 'changed' && (
						<AnswerClosingPicker
							isPhone
							choice={closingChoice}
							closing={closing}
							choices={pickableChoices}
							onPick={setChosenClosing}
							onChange={handleChangeClosing}
						/>
					)}
					<Interactive
						className="message-answer-field-attach"
						icon="paperclip"
						value="Bijlage toevoegen"
						onClick={() => fileInput.current?.click()}
					/>
					<Button
						value={isPhone ? undefined : 'Versturen'}
						ariaLabel="Versturen"
						icon="send"
						iconPosition="end"
						size={isPhone ? undefined : 'small'}
						disabled={html === '' || closings.isPending}
						isPending={sendReply.isPending}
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
		</div>
	);
};

export default MessageAnswerField;
