'use client';

// 'use client' makes this tab also run in the browser: it keeps the note being typed in state and saves and removes
// notes there.

import { useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import Button from '@/materials/basics/Button/Button';
import Card from '@/materials/components/Card/Card';
import Modal from '@/materials/components/Modal/Modal';
import Field from '@/materials/forms/Field/Field';
import TextArea from '@/materials/forms/TextArea/TextArea';

import type { DossierNote } from '../lid/_data/loadDossier';
import { useAddNote } from '../lid/_data/useAddNote';
import { useRemoveNote } from '../lid/_data/useRemoveNote';

import MemberHistory, { buildNoteEntry } from './MemberHistory';

// The tab "Notities" of a dossier: a new note on top, then every note, newest first, each with "Verwijderen". For a
// head yakuza, the oyabun and a web developer the notes others removed follow under "Gearchiveerd".

type NotesTabProps = {
	// The member of the dossier.
	memberId: number;
	// Their notes, newest first.
	items: DossierNote[];
	// The notes removed by archiving them, newest first (see Dossier.archivedNotes).
	archivedItems: DossierNote[];
	// Shows the form for a new note and "Verwijderen"; only with edit access to Leden.
	canEdit: boolean;
};

// A note goes in under the name of whoever writes it (the database fills that in) and lands in the log. Removing one
// goes through remove_member_note(), which decides whether it archives or deletes; this tab only shows the matching
// buttons and words.
const NotesTab = ({
	memberId,
	items,
	archivedItems,
	canEdit,
}: NotesTabProps) => {
	const { own } = useDashboard();
	const addNote = useAddNote();
	const removeNote = useRemoveNote();
	const [body, setBody] = useState('');
	const [noteToRemove, setNoteToRemove] = useState<DossierNote>();
	// Whether whoever looks deletes notes for real, exactly as private.can_delete_notes() in the database decides.
	const canDeleteNotes = own.rank === 'head_yakuza' || own.rank === 'oyabun' || own.roles.includes('web_developer');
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
		<div className="members-stack">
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
						disabled={body.trim() === '' || addNote.isPending}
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
				onOpenChange={(isOpen) => !isOpen && setNoteToRemove(undefined)}
				variant="danger"
				title="Notitie verwijderen?"
				text={canDeleteForGood ? 'De notitie gaat voorgoed weg. Dit kan niet ongedaan worden gemaakt.' : 'De notitie verdwijnt uit het dossier.'}
				confirmLabel="Verwijderen"
				isConfirmDisabled={removeNote.isPending}
				onConfirm={handleRemove}
			/>
		</div>
	);
};

export default NotesTab;
