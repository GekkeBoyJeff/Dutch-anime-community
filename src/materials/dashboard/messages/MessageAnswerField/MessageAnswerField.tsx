// MessageAnswerField is the answer to an open conversation in "Berichten" while it is written: to whom and from which
// address it goes, its text with bold, italic, links and files, and the closing chosen for it; "Versturen" sends it.
// MessageConversation shows it at the bottom of every open form and mail conversation.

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
import { formatFileSize } from '@/lib/formatFileSize';
import { CLOSING_URL } from '@/lib/messages/buildMessageUrls';
import { fillClosing, summarizeClosing } from '@/lib/messages/fillClosing';
import { notify } from '@/lib/notify';
import Button from '@/materials/basics/Button/Button';
import Content from '@/materials/basics/Content/Content';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';
import Menu from '@/materials/components/Menu/Menu';
import Modal from '@/materials/components/Modal/Modal';
import FileList from '@/materials/dashboard/FileList/FileList';
import RichTextField, { RICH_TEXT_LINK_PATTERN, RICH_TEXT_LINK_PLACEHOLDER } from '@/materials/forms/RichTextField/RichTextField';
import TextToolbar from '@/materials/forms/TextToolbar/TextToolbar';

export type MessageAnswerFieldProps = {
	// What the answer goes to.
	target: MessageTarget;
	// The address the answer goes to, after "Aan".
	contactAddress: string;
	// The name of who the answer goes to: the field asks to write to their first name. Defaults to none.
	contactName?: string;
	// The address of the mailbox the answer goes out from, after "vanaf".
	mailboxAddress: string;
};

// Which closing goes under this answer: DAC's, the member's own, none, or one changed in this mail only.
type AnswerClosingChoice = 'everyone' | 'own' | 'none' | 'changed';

// What the button of the closing, and the choice it opens, say for each choice.
const CLOSING_LABELS: Record<AnswerClosingChoice, string> = {
	everyone: 'Die van DAC',
	own: 'Mijn eigen',
	none: 'Geen afsluiting',
	changed: 'Aangepast',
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

// The first name of who it goes to, for the grey text in the field ("Schrijf een antwoord aan Anouk").
const findFirstName = (name: string | undefined): string | undefined => name?.trim().split(/\s+/)[0] || undefined;

// DAC's logo, which is always under a closing, as mail-sync sends it.
const AnswerClosingLogo = () => (
	<Media
		variant="plain"
		src="/media/dac-logo.svg"
		alt="Logo van de Dutch Anime Community"
		size={24}
		ratio="1by1"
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

// A closing changed in this mail only, to type in place, with "Terugzetten" and DAC's logo under it.
const ChangedClosing = ({
	value,
	onValueChange,
	onReset,
}: ChangedClosingProps) => (
	<div className="message-answer-field-closing is-changed">
		<p className="body is-small message-answer-field-changed">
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
		<AnswerClosingLogo />
	</div>
);

type AnswerClosingSheetProps = {
	// Whether it is open.
	open: boolean;
	// The closing chosen now.
	choice: AnswerClosingChoice;
	// The closing that goes out, a little HTML; null for none.
	closing: string | null;
	// The closings the member may pick besides the one chosen now.
	choices: AnswerClosingChoice[];
	// Called with the closing picked.
	onPick: (choice: AnswerClosingChoice) => void;
	// Makes the closing a text of this mail only.
	onChange: () => void;
	// Called when it closes.
	onClose: () => void;
};

// On a phone, the choice of a closing as a sheet from the bottom: the closing that goes out, with DAC's logo, and
// buttons for "Aanpassen in deze mail" and the other closings.
const AnswerClosingSheet = ({
	open,
	choice,
	closing,
	choices,
	onPick,
	onChange,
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
				<AnswerClosingLogo />
			</div>
		)}
		<div className="message-answer-field-sheet-actions">
			<Button
				value="Aanpassen in deze mail"
				icon="edit"
				iconPosition="start"
				variant="outline"
				size="small"
				onClick={onChange}
			/>
			{choices.filter((other) => other !== choice).map((other) => (
				<Button
					key={other}
					value={other === 'none' ? 'Geen' : CLOSING_LABELS[other]}
					variant="outline"
					size="small"
					onClick={() => onPick(other)}
				/>
			))}
		</div>
	</Modal>
);

// What the wide and the phone layout of the field show and do; MessageAnswerField keeps it.
type AnswerFieldPartProps = {
	// The answer as typed, a little HTML.
	html: string;
	// Called with the answer as it is typed.
	onHtmlChange: (html: string) => void;
	// The address it goes to.
	contactAddress: string;
	// The first name of who it goes to, for the grey text in the field. Undefined when it is not known.
	firstName?: string;
	// The files chosen for the answer.
	files: File[];
	// Called with a file to take out.
	onRemoveFile: (file: File) => void;
	// Opens the picker of a picture.
	onPickImage: () => void;
	// Opens the picker of a file.
	onPickFile: () => void;
	// The closing chosen now.
	closingChoice: AnswerClosingChoice;
	// The closing that goes out, a little HTML; null for none.
	closing: string | null;
	// The closings the member may pick.
	pickableChoices: AnswerClosingChoice[];
	// The closing as changed in this mail.
	changedClosing: string;
	// Called with the changed closing as it is typed.
	onChangedClosingChange: (html: string) => void;
	// Called with the closing picked.
	onPickClosing: (choice: AnswerClosingChoice) => void;
	// Makes the closing a text of this mail only.
	onChangeClosing: () => void;
	// Puts the usual closing back.
	onResetClosing: () => void;
	// Whether "Versturen" is off: nothing typed, or the closings still load.
	isSendOff: boolean;
	// Whether the answer is being sent.
	isSending: boolean;
	// Sends the answer.
	onSend: () => void;
};

type AnswerFieldWideProps = AnswerFieldPartProps & {
	// The address of the mailbox it goes out from.
	mailboxAddress: string;
};

// From the tablet up: "Aan … · vanaf …", the text, the chosen files, the closing in grey with DAC's logo (or changed in
// place), and one row of tools under it: bold, italic, a link, a picture and a file, then the choice of the closing and
// "Versturen". The one bar serves the answer and a changed closing alike.
const AnswerFieldWide = ({
	html,
	onHtmlChange,
	contactAddress,
	firstName,
	files,
	onRemoveFile,
	onPickImage,
	onPickFile,
	closingChoice,
	closing,
	pickableChoices,
	changedClosing,
	onChangedClosingChange,
	onPickClosing,
	onChangeClosing,
	onResetClosing,
	isSendOff,
	isSending,
	onSend,
	mailboxAddress,
}: AnswerFieldWideProps) => {
	const [isLinkOpen, setIsLinkOpen] = useState(false);

	return (
		<>
			<p className="body is-small message-answer-field-route">
				Aan <span className="message-answer-field-address">{contactAddress}</span> · vanaf {mailboxAddress}
			</p>
			<RichTextField
				value={html}
				onValueChange={onHtmlChange}
				ariaLabel={`Antwoord aan ${contactAddress}`}
				placeholder={firstName ? `Schrijf een antwoord aan ${firstName}` : 'Schrijf een antwoord'}
				variant="plain"
			/>
			{files.length > 0 && (
				<AnswerFiles
					files={files}
					onRemove={onRemoveFile}
				/>
			)}
			{closingChoice === 'changed' && (
				<ChangedClosing
					value={changedClosing}
					onValueChange={onChangedClosingChange}
					onReset={onResetClosing}
				/>
			)}
			{closingChoice !== 'changed' && closing && (
				<div className="message-answer-field-closing">
					<Content
						value={closing}
						size="small"
					/>
					<AnswerClosingLogo />
				</div>
			)}
			<div className="message-answer-field-tools">
				<TextToolbar
					variant="icon"
					items={[
						{
							value: 'Afbeelding',
							icon: 'image',
							onClick: onPickImage,
						},
						{
							value: 'Bestand',
							icon: 'paperclip',
							onClick: onPickFile,
						},
					]}
					linkPattern={RICH_TEXT_LINK_PATTERN}
					linkPlaceholder={RICH_TEXT_LINK_PLACEHOLDER}
					isLinkOpen={isLinkOpen}
					onLinkOpenChange={setIsLinkOpen}
				/>
				<Menu
					heading={CLOSING_HEADING}
					value={CLOSING_LABELS[closingChoice]}
					items={pickableChoices.map((choice) => ({ label: CLOSING_LABELS[choice] }))}
					actions={[
						{
							label: 'Aanpassen in deze mail',
							icon: 'edit',
							onClick: onChangeClosing,
						},
						{
							label: 'Naar Afsluiting',
							icon: 'sliders',
							url: CLOSING_URL,
						},
					]}
					onValueChange={(label) => {
						const picked = pickableChoices.find((choice) => CLOSING_LABELS[choice] === label);

						if (picked) {
							onPickClosing(picked);
						}
					}}
				>
					<Interactive
						className="message-answer-field-closing-choice"
						ariaLabel={`${CLOSING_HEADING}: ${CLOSING_LABELS[closingChoice]}`}
					>
						<Icon name="edit" />
						{CLOSING_LABELS[closingChoice]}
						<Icon name="chevron-down" />
					</Interactive>
				</Menu>
				<Button
					value="Versturen"
					icon="send"
					size="small"
					disabled={isSendOff}
					isPending={isSending}
					onClick={onSend}
				/>
			</div>
		</>
	);
};

// On a phone: a closing changed in this mail, the chosen files, the closing as a button that opens a sheet to choose
// it, and one round field with the text, a picture, a file and a round send button.
const AnswerFieldPhone = ({
	html,
	onHtmlChange,
	contactAddress,
	firstName,
	files,
	onRemoveFile,
	onPickImage,
	onPickFile,
	closingChoice,
	closing,
	pickableChoices,
	changedClosing,
	onChangedClosingChange,
	onPickClosing,
	onChangeClosing,
	onResetClosing,
	isSendOff,
	isSending,
	onSend,
}: AnswerFieldPartProps) => {
	const [isSheetOpen, setIsSheetOpen] = useState(false);

	return (
		<>
			{closingChoice === 'changed' && (
				<ChangedClosing
					value={changedClosing}
					onValueChange={onChangedClosingChange}
					onReset={onResetClosing}
				/>
			)}
			{files.length > 0 && (
				<AnswerFiles
					files={files}
					onRemove={onRemoveFile}
				/>
			)}
			<Interactive
				className="message-answer-field-closing-button"
				ariaLabel={`${CLOSING_HEADING}: ${CLOSING_LABELS[closingChoice]}`}
				ariaExpanded={isSheetOpen}
				onClick={() => setIsSheetOpen(true)}
			>
				{closing && <AnswerClosingLogo />}
				<span className="message-answer-field-closing-button-text">
					{closing ? summarizeClosing(closing).replace('\n', ' ') : CLOSING_LABELS[closingChoice]}
				</span>
				<Icon name="chevron-down" />
			</Interactive>
			<div className="message-answer-field-round">
				<RichTextField
					value={html}
					onValueChange={onHtmlChange}
					ariaLabel={`Antwoord aan ${contactAddress}`}
					placeholder={firstName ? `Antwoord aan ${firstName}` : 'Schrijf een antwoord'}
					variant="plain"
				/>
				<Interactive
					icon="image"
					value="Afbeelding"
					onClick={onPickImage}
				/>
				<Interactive
					icon="paperclip"
					value="Bestand"
					onClick={onPickFile}
				/>
				<Button
					icon="send"
					ariaLabel="Versturen"
					disabled={isSendOff}
					isPending={isSending}
					onClick={onSend}
				/>
			</div>
			<AnswerClosingSheet
				open={isSheetOpen}
				choice={closingChoice}
				closing={closing}
				choices={pickableChoices}
				onPick={(choice) => {
					onPickClosing(choice);
					setIsSheetOpen(false);
				}}
				onChange={() => {
					onChangeClosing();
					setIsSheetOpen(false);
				}}
				onClose={() => setIsSheetOpen(false)}
			/>
		</>
	);
};

// The closing under the text (on a phone, on the button above the field) is the one chosen on "Berichten › Afsluiting"
// until the member picks another for this answer. "Versturen" is off while nothing is typed or the closings still
// load, and shows a spinner while the files go up and the answer is stored; when the closings did not load, the answer
// goes without one. Once it is stored the field empties, and the conversation shows the answer as a bubble.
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
	const imageInput = useRef<HTMLInputElement>(null);
	const fileInput = useRef<HTMLInputElement>(null);
	const [html, setHtml] = useState('');
	const [files, setFiles] = useState<File[]>([]);
	const [chosenClosing, setChosenClosing] = useState<AnswerClosingChoice>();
	const [changedClosing, setChangedClosing] = useState('');

	// The closings with the member's name in place of {name}; while they load or when they did not, none.
	const everyoneClosing = closings.data ? fillClosing(closings.data.everyone, own.name) : null;
	const ownClosing = closings.data?.own ? fillClosing(closings.data.own.body, own.name) : null;
	// Until the member chooses, the closing they chose on "Berichten › Afsluiting".
	const closingChoice = chosenClosing ?? (closings.data?.own?.is_used ? 'own' : 'everyone');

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

	const partProps: AnswerFieldPartProps = {
		html,
		onHtmlChange: setHtml,
		contactAddress,
		firstName: findFirstName(contactName),
		files,
		onRemoveFile: (removed) => setFiles(files.filter((file) => file !== removed)),
		onPickImage: () => imageInput.current?.click(),
		onPickFile: () => fileInput.current?.click(),
		closingChoice,
		closing,
		// "Mijn eigen" only for a member who wrote one.
		pickableChoices: ownClosing ? ['everyone', 'own', 'none'] : ['everyone', 'none'],
		changedClosing,
		onChangedClosingChange: setChangedClosing,
		onPickClosing: setChosenClosing,
		// The closing that goes out now becomes a text of this mail only, to change in place.
		onChangeClosing: () => {
			setChangedClosing(closing ?? everyoneClosing ?? '');
			setChosenClosing('changed');
		},
		onResetClosing: handleResetClosing,
		isSendOff: html === '' || closings.isPending,
		isSending: sendReply.isPending,
		onSend: () => sendReply.mutate({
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
		}),
	};

	return (
		<div className="message-answer-field">
			{isPhone ? <AnswerFieldPhone {...partProps} /> : (
				<AnswerFieldWide
					{...partProps}
					mailboxAddress={mailboxAddress}
				/>
			)}
			<input
				ref={imageInput}
				type="file"
				accept="image/*"
				multiple
				hidden
				onChange={handleFilesPicked}
			/>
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
