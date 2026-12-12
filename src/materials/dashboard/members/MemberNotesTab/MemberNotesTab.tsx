// MemberNotesTab is the tab "Notities" of a dossier: a new note on top, then every note, newest first, each with
// "Verwijderen". For a head yakuza, the oyabun and a web developer the notes others removed follow under "Gearchiveerd".

import { useState } from 'react';

import { useAddNote, useRemoveNote } from '@/data/members/notes';
import { useDashboard } from '@/hooks/useDashboard';
import Button from '@/materials/basics/Button/Button';
import Stack from '@/materials/basics/Stack/Stack';
import Card from '@/materials/components/Card/Card';
import Modal from '@/materials/components/Modal/Modal';
import MemberHistory, { buildNoteEntry } from '@/materials/dashboard/members/MemberHistory/MemberHistory';
import Field from '@/materials/forms/Field/Field';
import TextArea from '@/materials/forms/TextArea/TextArea';

export type DossierNote = {
	id: number;
	body: string;
	createdAt: string;
	writtenBy?: string;
	// The member who wrote it, to tell a viewer's own notes apart.
	writerId?: number;
	// When the note was removed by archiving it, and by whom; only an archived note has them.
	archivedAt?: string;
	archivedBy?: string;
};

export type MemberNotesTabProps = {
	// The member whose dossier it is: a new note is about them.
	memberId: number;
	// Their notes, newest first.
	items: DossierNote[];
	// The notes removed by archiving them, newest first (see Dossier.archivedNotes).
	archivedItems: DossierNote[];
	// Shows the form for a new note and "Verwijderen"; only with edit access to Leden.
	canEdit: boolean;
};

const MemberNotesTab = ({
	memberId,
	items,
	archivedItems,
	canEdit,
}: MemberNotesTabProps) => {
	const { own } = useDashboard();
	const addNote = useAddNote();
	const removeNote = useRemoveNote();
	const [body, setBody] = useState('');
	const [noteToRemove, setNoteToRemove] = useState<DossierNote>();
	// Whether whoever looks deletes notes for real, exactly as private.can_delete_notes() in the database decides.
	const canDeleteNotes = own.rank === 'head_yakuza' || own.isOyabun || own.isWebDeveloper;
	// The three who delete notes delete a note for good only on someone else's dossier: a note about themselves they
	// archive, as anyone else removes their own notes, and only another of the three deletes it. So on their own dossier
	// they get the archive wording, and no "Verwijderen" on the archived notes.
	const canDeleteForGood = canDeleteNotes && memberId !== own.id;
	const canRemove = (note: DossierNote): boolean => {
		if (!canEdit) {
			return false;
		}

		if (note.archivedAt !== undefined) {
			return canDeleteForGood;
		}

		return canDeleteNotes || note.writerId === own.id;
	};
	const buildEntry = (note: DossierNote) => buildNoteEntry(note, canRemove(note) ? () => setNoteToRemove(note) : undefined);

	const handleSave = () => addNote.mutate({
		memberId,
		body: body.trim(),
	}, {
		onSuccess: () => setBody(''),
	});

	const handleRemove = () => {
		if (!noteToRemove) {
			return;
		}

		removeNote.mutate(noteToRemove.id, {
			onSuccess: () => setNoteToRemove(undefined),
		});
	};

	return (
		<Stack className="member-notes-tab">
			{canEdit && (
				<Card title="Notitie toevoegen">
					<Field
						label="Notitie"
						description="Alleen de yakuza lezen het. Het lid ziet het niet."
					>
						<TextArea
							size="small"
							rows={3}
							maxLength={2000}
							value={body}
							onChange={(change) => setBody(change.target.value)}
						/>
					</Field>
					<Button
						size="small"
						value="Notitie opslaan"
						disabled={body.trim() === ''}
						isPending={addNote.isPending}
						onClick={handleSave}
					/>
				</Card>
			)}
			<MemberHistory
				title="Notities"
				items={items.map(buildEntry)}
				hasFilter={false}
			/>
			{archivedItems.length > 0 && (
				<MemberHistory
					title="Gearchiveerd"
					items={archivedItems.map(buildEntry)}
					hasFilter={false}
				/>
			)}
			<Modal
				open={noteToRemove !== undefined}
				onClose={() => setNoteToRemove(undefined)}
				variant="danger"
				title="Notitie verwijderen?"
				text={canDeleteForGood ? 'De notitie gaat voorgoed weg. Dit kan niet ongedaan worden gemaakt.' : 'De notitie verdwijnt uit het dossier.'}
				confirmLabel="Verwijderen"
				isConfirmPending={removeNote.isPending}
				onConfirm={handleRemove}
			/>
		</Stack>
	);
};

export default MemberNotesTab;
