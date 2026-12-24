import { useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { formatWhen } from '@/lib/formatDates';
import { formatFileSize } from '@/lib/formatFileSize';
import { getFirstName } from '@/lib/getFirstName';
import { matchesSearch } from '@/lib/matchesSearch';
import Stack from '@/materials/basics/Stack/Stack';
import type { TagProps } from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import type { MenuItem } from '@/materials/components/Menu/Menu';
import Modal from '@/materials/components/Modal/Modal';
import FileList from '@/materials/dashboard/FileList/FileList';
import type { FileListItem } from '@/materials/dashboard/FileList/FileList';
import FilterBar from '@/materials/dashboard/FilterBar/FilterBar';
import Hint from '@/materials/dashboard/Hint/Hint';
import Field from '@/materials/forms/Field/Field';
import FileUpload from '@/materials/forms/FileUpload/FileUpload';
import Select from '@/materials/forms/Select/Select';
import type { SelectOption } from '@/materials/forms/Select/Select';
import TextInput from '@/materials/forms/TextInput/TextInput';
import type { ConventionEdition, LoadedConvention } from '@/modules/cons/data/conventions';
import type { ConventionDocument } from '@/modules/cons/data/documents';
import {
	CONVENTION_DOCUMENT_MAX_SIZE,
	CONVENTION_DOCUMENT_TYPES,
	downloadConventionDocument,
	openConventionDocument,
	useMoveConventionDocument,
	useRemoveConventionDocument,
	useRenameConventionDocument,
	useSetDocumentForStaff,
	useUploadConventionDocuments,
} from '@/modules/cons/data/documents';

export type ConventionDocumentsProps = {
	// The convention with its editions and their documents, as its page loaded it.
	convention: LoadedConvention;
};

// The value of "Alle edities" in the choice of edition.
const ALL_EDITIONS = 'all';

// The tag beside a document that the staff of its edition reads.
const STAFF_TAG: TagProps = {
	value: 'Staff ziet dit',
	tone: 'good-text',
	icon: 'eye',
};

// The row of a document, here and under "Bestanden" on the "Overzicht": its name opens the file, the line under it
// says how large it is and who uploaded it when ("2,4 MB · Name · 4 dec"), a tag says when its staff reads it, and the
// button at its end saves the file.
export const buildConventionDocumentItem = (document: ConventionDocument, actions?: MenuItem[]): FileListItem => ({
	key: String(document.id),
	name: document.name,
	sub: [
		formatFileSize(document.sizeBytes),
		document.uploadedBy && getFirstName(document.uploadedBy.name),
		formatWhen(document.createdAt, 'day'),
	].filter(Boolean).join(' · '),
	tag: document.isForStaff ? STAFF_TAG : undefined,
	onOpen: () => openConventionDocument(document),
	onDownload: () => downloadConventionDocument(document),
	actions,
});

// The edition a new file goes to: the one chosen, or under "Alle edities" the next one, or the last one when none is
// planned. None when the convention has no editions.
const findUploadEdition = (convention: LoadedConvention, choice: string): ConventionEdition | undefined => {
	const chosen = convention.editions.find((edition) => String(edition.eventId) === choice);

	return chosen ?? convention.nextEdition ?? convention.editions.at(-1);
};

type ConventionDocumentNameDialogProps = {
	// The document to rename.
	document: ConventionDocument;
	// Shows a spinner on "Opslaan" while it is saved.
	isPending: boolean;
	// Closes the dialog without saving.
	onClose: () => void;
	// Saves the name typed.
	onConfirm: (name: string) => void;
};

// "Naam wijzigen": the name the list shows, starting from the one it has.
const ConventionDocumentNameDialog = ({
	document,
	isPending,
	onClose,
	onConfirm,
}: ConventionDocumentNameDialogProps) => {
	const [name, setName] = useState(document.name);

	return (
		<Modal
			open
			onClose={onClose}
			title="Naam wijzigen"
			text="Alleen de naam in de lijst verandert, niet het bestand."
			confirmLabel="Opslaan"
			isConfirmDisabled={!name.trim()}
			isConfirmPending={isPending}
			onConfirm={() => onConfirm(name)}
		>
			<Field label="Naam">
				<TextInput
					value={name}
					maxLength={200}
					onValueChange={setName}
				/>
			</Field>
		</Modal>
	);
};

type ConventionDocumentEditionDialogProps = {
	// The document to move.
	document: ConventionDocument;
	// The editions it can move to: every other edition of the convention.
	editions: ConventionEdition[];
	// Shows a spinner on "Verplaatsen" while it is saved.
	isPending: boolean;
	// Closes the dialog without saving.
	onClose: () => void;
	// Moves the document to the edition chosen.
	onConfirm: (edition: ConventionEdition) => void;
};

// "Naar een andere editie": one of the convention's other editions.
const ConventionDocumentEditionDialog = ({
	document,
	editions,
	isPending,
	onClose,
	onConfirm,
}: ConventionDocumentEditionDialogProps) => {
	const [eventId, setEventId] = useState<string | null>(null);
	const chosen = editions.find((edition) => String(edition.eventId) === eventId);

	return (
		<Modal
			open
			onClose={onClose}
			title="Naar een andere editie"
			text={`${document.name} hoort daarna bij die editie, ook voor de staff.`}
			confirmLabel="Verplaatsen"
			isConfirmDisabled={!chosen}
			isConfirmPending={isPending}
			onConfirm={() => chosen && onConfirm(chosen)}
		>
			<Field label="Editie">
				<Select
					value={eventId}
					placeholder="Kies een editie"
					items={editions.map((edition) => ({
						value: String(edition.eventId),
						label: edition.name,
					}))}
					onValueChange={setEventId}
				/>
			</Field>
		</Modal>
	);
};

// The documents of one edition, as the list shows them under its name.
type ConventionDocumentGroup = {
	edition: ConventionEdition;
	documents: ConventionDocument[];
};

// The dialog of a document's ⋯ menu while it is open.
type ConventionDocumentRequest = {
	document: ConventionDocument;
	kind: 'rename' | 'move';
};

type ConventionDocumentGroupsProps = {
	// The convention, for its editions and to know whether it has documents at all.
	convention: LoadedConvention;
	// The editions with the documents that are chosen and found, newest edition first.
	groups: ConventionDocumentGroup[];
	// Gives each document its ⋯ menu; without it a document only opens and saves.
	canEdit: boolean;
};

// The editions, each with its name in small grey capitals and its count, and its documents under it, each with a button
// that saves it and, with edit access, its ⋯ menu: "Downloaden", "Naam wijzigen", "Naar een andere editie" (when there
// is another), "Staff ziet dit" and "Verwijderen". They stand in the tab's Stack, so each edition enters in its turn.
const ConventionDocumentGroups = ({
	convention,
	groups,
	canEdit,
}: ConventionDocumentGroupsProps) => {
	const rename = useRenameConventionDocument();
	const move = useMoveConventionDocument();
	const remove = useRemoveConventionDocument();
	const setForStaff = useSetDocumentForStaff(convention.convention.id);
	const [request, setRequest] = useState<ConventionDocumentRequest>();
	const close = { onSuccess: () => setRequest(undefined) };

	// The ⋯ menu of a document, for whoever may change Cons; none without edit access.
	const buildDocumentMenu = (document: ConventionDocument, edition: ConventionEdition): MenuItem[] | undefined => {
		if (!canEdit) {
			return undefined;
		}

		const items: MenuItem[] = [
			{
				label: 'Downloaden',
				icon: 'download',
				onClick: () => downloadConventionDocument(document),
			},
			{
				label: 'Naam wijzigen',
				icon: 'edit',
				onClick: () => setRequest({
					document,
					kind: 'rename',
				}),
			},
		];

		if (convention.editions.length > 1) {
			items.push({
				label: 'Naar een andere editie',
				icon: 'calendar',
				onClick: () => setRequest({
					document,
					kind: 'move',
				}),
			});
		}

		items.push(
			{
				label: 'Staff ziet dit',
				icon: 'eye',
				description: `Bij Informatie van ${edition.name}`,
				checked: document.isForStaff,
				onClick: () => setForStaff.mutate({
					documentId: document.id,
					isForStaff: !document.isForStaff,
				}),
			},
			{
				label: 'Verwijderen',
				icon: 'trash',
				isDanger: true,
				onClick: () => remove.mutate(document),
			},
		);

		return items;
	};

	return (
		<>
			{groups.map(({ edition, documents }) => (
				<section
					key={edition.eventId}
					className="convention-documents-group"
				>
					<div className="convention-documents-head">
						<Title
							text={edition.name}
							size="caption-caps"
							element="h2"
						/>
						<span className="body is-caption convention-documents-count">{documents.length}</span>
					</div>
					<FileList items={documents.map((document) => buildConventionDocumentItem(document, buildDocumentMenu(document, edition)))} />
				</section>
			))}
			{groups.length === 0 && convention.documents.length === 0 && <p className="body is-small">Nog geen documenten.</p>}
			{groups.length === 0 && convention.documents.length > 0 && <p className="body is-small">Geen document gevonden.</p>}

			{request?.kind === 'rename' && (
				<ConventionDocumentNameDialog
					document={request.document}
					isPending={rename.isPending}
					onClose={() => setRequest(undefined)}
					onConfirm={(name) => rename.mutate({
						document: request.document,
						name,
					}, close)}
				/>
			)}

			{request?.kind === 'move' && (
				<ConventionDocumentEditionDialog
					document={request.document}
					editions={convention.editions.toReversed().filter((edition) => edition.eventId !== request.document.eventId)}
					isPending={move.isPending}
					onClose={() => setRequest(undefined)}
					onConfirm={(edition) => move.mutate({
						document: request.document,
						edition,
					}, close)}
				/>
			)}
		</>
	);
};

/**
 * ConventionDocuments is the tab "Documenten" of a convention: the documents of its editions under the name of each
 * edition in small grey capitals with their count, newest edition first, searched by name and narrowed to one edition,
 * each opening its file. With edit access to Cons a file is uploaded here, from a slim bar above the list, and in a
 * document's ⋯ menu it is saved, renamed, moved to another edition, marked for the staff or removed.
 *
 * Without editions there is nowhere for a document to go, so the tab says how to get one.
 */
const ConventionDocuments = ({ convention }: ConventionDocumentsProps) => {
	const { access } = useDashboard();
	const canEdit = access.cons === 'edit';
	const upload = useUploadConventionDocuments();
	const [choice, setChoice] = useState(ALL_EDITIONS);
	const [search, setSearch] = useState('');
	const newestEditions = convention.editions.toReversed();
	const uploadEdition = findUploadEdition(convention, choice);
	const chosenEditions = newestEditions.filter((edition) => choice === ALL_EDITIONS || String(edition.eventId) === choice);
	const foundDocuments = convention.documents.filter((document) => matchesSearch([document.name], search));
	const groups = chosenEditions
		.map((edition) => ({
			edition,
			documents: foundDocuments.filter((document) => document.eventId === edition.eventId),
		}))
		.filter((group) => group.documents.length > 0);

	if (!uploadEdition) {
		return (
			<EmptyState
				amelia="peeking"
				title="Nog geen edities"
				text="Een document hoort bij een editie. Koppel of maak er eerst een onder Edities."
			/>
		);
	}

	return (
		<Stack className="convention-documents">
			<FilterBar
				choice={{
					variant: 'chip',
					ariaLabel: 'Welke editie',
					value: choice,
					items: [
						{
							value: ALL_EDITIONS,
							label: 'Alle edities',
							icon: 'calendar',
						},
						...newestEditions.map((edition): SelectOption => ({
							value: String(edition.eventId),
							label: edition.name,
							icon: 'calendar',
						})),
					],
					onValueChange: (value) => setChoice(value ?? ALL_EDITIONS),
				}}
				search={{
					value: search,
					placeholder: 'Zoek in documenten',
					ariaLabel: 'Zoek in de documenten',
					onValueChange: setSearch,
				}}
			/>
			{canEdit && (
				<FileUpload
					variant="bar"
					label="Sleep een bestand hierheen"
					buttonLabel="kies een bestand"
					description={`Naar ${uploadEdition.name} · PDF, Word of een foto, tot 10 MB`}
					accept={CONVENTION_DOCUMENT_TYPES}
					maxSize={CONVENTION_DOCUMENT_MAX_SIZE}
					isPending={upload.isPending}
					onFiles={(files) => files.length > 0 && upload.mutate({
						edition: uploadEdition,
						files,
					})}
				/>
			)}
			<ConventionDocumentGroups
				convention={convention}
				groups={groups}
				canEdit={canEdit}
			/>
			<Hint
				icon="eye"
				text="Staff ziet wat bij hun editie hoort en Staff ziet dit heeft, zoals de plattegrond."
			/>
		</Stack>
	);
};

export default ConventionDocuments;
