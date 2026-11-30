'use client';

// 'use client' makes this tab also run in the browser: it keeps the note being typed in state and saves it there.

import { useState } from 'react';

import { getSupabase } from '@/lib/supabase';
import Button from '@/materials/basics/Button/Button';
import Card from '@/materials/components/Card/Card';
import { notify } from '@/materials/components/Notification/Notification';
import Field from '@/materials/forms/Field/Field';
import TextArea from '@/materials/forms/TextArea/TextArea';

import type { HistoryEntry } from './History';
import History from './History';

// The tab "Notities" of a dossier: a new note on top, then every note, newest first.

type NotesTabProps = {
	// The member of the dossier.
	memberId: number;
	// Their notes, as entries of the history.
	items: HistoryEntry[];
	// Shows the form for a new note; only with edit access to Leden.
	canEdit: boolean;
	// Called after a note is saved.
	onChange: () => void;
};

// A note goes in under the name of whoever writes it (the database fills that in) and lands in the log.
const NotesTab = ({
	memberId,
	items,
	canEdit,
	onChange,
}: NotesTabProps) => {
	const [body, setBody] = useState('');
	const [isSaving, setIsSaving] = useState(false);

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

	return (
		<div className="leden-stack">
			{canEdit && (
				<Card header={<h2 className="title is-h4">Notitie toevoegen</h2>}>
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
						className="leden-card-action"
					/>
				</Card>
			)}
			<History
				title="Notities"
				items={items}
				hasFilter={false}
			/>
		</div>
	);
};

export default NotesTab;
