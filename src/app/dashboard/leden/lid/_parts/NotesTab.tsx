'use client';

// 'use client' makes this tab also run in the browser: it keeps the note being typed in state and saves and removes
// notes there.

import { useState } from 'react';

import { getSupabase } from '@/lib/supabase';
import Button from '@/materials/basics/Button/Button';
import Card from '@/materials/components/Card/Card';
import Modal from '@/materials/components/Modal/Modal';
import { notify } from '@/materials/components/Notification/Notification';
import Field from '@/materials/forms/Field/Field';
import TextArea from '@/materials/forms/TextArea/TextArea';

import type { Dossier, DossierNote } from '../../_data/loadDossier';
import History, { buildNoteEntry } from '../../_parts/History';

// The tab "Notities" of a dossier: a new note on top, then every note, newest first, each with "Verwijderen". For a
// head yakuza, the oyabun and a web developer the notes others removed follow under "Gearchiveerd".

type NotesTabProps = {
	// The member of the dossier.
	memberId: number;
	// Their notes, newest first.
	items: DossierNote[];
	// The notes removed by archiving them, newest first (see Dossier.archivedNotes).
	archivedItems: DossierNote[];
	// Who is looking (see Dossier.viewer).
	viewer: Dossier['viewer'];
	// Shows the form for a new note and "Verwijderen"; only with edit access to Leden.
	canEdit: boolean;
	// Called after a note is saved or removed.
	onChange: () => void;
};

// A note goes in under the name of whoever writes it (the database fills that in) and lands in the log. Removing one
// goes through remove_member_note(), which decides whether it archives or deletes; this tab only shows the matching
// buttons and words.
const NotesTab = ({
	memberId,
	items,
	archivedItems,
	viewer,
	canEdit,
	onChange,
}: NotesTabProps) => {
	const [body, setBody] = useState('');
	const [isSaving, setIsSaving] = useState(false);
	const [noteToRemove, setNoteToRemove] = useState<DossierNote>();
	// The three who delete notes (see Dossier.archivedNotes) delete a note for good only on someone else's dossier: a
	// note about themselves they archive, as anyone else removes their own notes, and only another of the three deletes
	// it. So on their own dossier they get the archive wording, and no "Verwijderen" on the archived notes.
	const canDeleteForGood = viewer.canDeleteNotes && memberId !== viewer.id;
	const canRemove = (note: DossierNote): boolean => {
		if (!canEdit) {
			return false;
		}

		if (note.archivedAt !== undefined) {
			return canDeleteForGood;
		}

		return viewer.canDeleteNotes || note.writerId === viewer.id;
	};
	const buildEntry = (note: DossierNote) => buildNoteEntry(note, canRemove(note) ? () => setNoteToRemove(note) : undefined);

	const handleSave = async () => {
		setIsSaving(true);

		const { error } = await getSupabase().from('member_notes').insert({
			member_id: memberId,
			body: body.trim(),
		});

		setIsSaving(false);

		if (error) {
			notify({
				title: 'De notitie is niet opgeslagen. Probeer het opnieuw.',
				type: 'error',
			});
			return;
		}

		notify({ title: 'Notitie opgeslagen.' });
		setBody('');
		onChange();
	};

	const handleRemove = async () => {
		if (!noteToRemove) {
			return;
		}

		const { error } = await getSupabase().rpc('remove_member_note', { target_note: noteToRemove.id });

		setNoteToRemove(undefined);

		if (error) {
			notify({
				title: 'Verwijderen lukte niet. Probeer het opnieuw.',
				type: 'error',
			});
			return;
		}

		notify({ title: 'Notitie verwijderd.' });
		onChange();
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
						disabled={body.trim() === '' || isSaving}
						onClick={handleSave}
					/>
				</Card>
			)}
			<History
				title="Notities"
				items={items.map(buildEntry)}
				hasFilter={false}
			/>
			{archivedItems.length > 0 && (
				<History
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
				onConfirm={handleRemove}
			/>
		</div>
	);
};

export default NotesTab;
