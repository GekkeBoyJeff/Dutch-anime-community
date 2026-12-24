import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { hasEditAccess } from '@/lib/dashboardModules';
import { formatFileSize } from '@/lib/formatFileSize';
import type { Access } from '@/lib/ranksAndRoles';
import { buildConventionUrl } from '@/lib/urls/buildConsUrls';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import QueryContent from '@/materials/dashboard/QueryContent/QueryContent';
import ConventionPractical from '@/modules/cons/components/ConventionPractical/ConventionPractical';
import ConventionPracticalEditor from '@/modules/cons/components/ConventionPracticalEditor/ConventionPracticalEditor';
import type { PracticalDraft } from '@/modules/cons/components/ConventionPracticalEditor/ConventionPracticalEditor';
import { downloadConventionDocument, openConventionDocument } from '@/modules/cons/data/documents';
import { editionPracticalQuery, useSaveEditionPractical } from '@/modules/cons/data/practicalParts';
import { formatPracticalChange } from '@/modules/cons/lib/formatPracticalChange';

export type ConPracticalProps = {
	// The con under Evenementen, whose files for the staff show and whose own Informatie is changed here.
	eventId: number;
	// Its name, in the form: "Je past de informatie aan voor Dutch Comic Con Zomer 2027".
	eventName: string;
	// The convention it is an edition of, whose Informatie shows.
	conventionId: number;
	// The viewer's access to Cons: with edit access "Aanpassen in Cons" shows, and the edition's own form.
	consAccess: Access;
};

/**
 * ConPractical is "Informatie" of a con under Evenementen: its convention's Informatie as this edition shows it
 * (without the parts hidden for the edition, with those changed for it, and its own parts), with when it was changed
 * last, then the edition's files for the staff and who at DAC to ask about the con. The event team changes what differs
 * for this edition in the same form as the convention's; with edit access to Cons, "Aanpassen in Cons" leads to the
 * convention's own. It loads itself, beside the con.
 */
const ConPractical = ({
	eventId,
	eventName,
	conventionId,
	consAccess,
}: ConPracticalProps) => {
	const { modules, own } = useDashboard();
	const practical = useQuery(editionPracticalQuery(conventionId, eventId));
	const save = useSaveEditionPractical();
	const [isEditing, setIsEditing] = useState(false);
	// What was typed in the edition's form; none until something is, so the form shows the edition as it is saved.
	const [draft, setDraft] = useState<PracticalDraft>();
	const canEdit = hasEditAccess(modules, 'events') || consAccess === 'edit';

	const stopEditing = () => {
		setIsEditing(false);
		setDraft(undefined);
	};

	return (
		<QueryContent
			query={practical}
			failedText="De informatie van deze con is niet geladen."
		>
			{(loaded) => {
				if (isEditing) {
					const value = draft ?? {
						address: '',
						parts: loaded.parts,
					};

					return (
						<ConventionPracticalEditor
							conventionName={loaded.conventionName}
							editionName={eventName}
							value={value}
							isPending={save.isPending}
							onValueChange={setDraft}
							onCancel={stopEditing}
							onSave={() => save.mutate({
								eventId,
								parts: value.parts,
							}, { onSuccess: stopEditing })}
						/>
					);
				}

				const shownParts = loaded.parts.filter((part) => !part.isHidden);
				const actions: ButtonProps[] = [];

				if (canEdit) {
					actions.push({
						value: 'Informatie aanpassen voor deze editie',
						icon: 'edit',
						iconPosition: 'start',
						onClick: () => setIsEditing(true),
					});
				}

				if (consAccess === 'edit') {
					actions.push({
						value: 'Aanpassen in Cons',
						icon: 'arrow-up-right',
						iconPosition: 'end',
						url: buildConventionUrl(conventionId, 'informatie'),
					});
				}

				return (
					<>
						<ConventionPractical
							text={loaded.lastChange
								? `Van ${loaded.conventionName} · ${formatPracticalChange(loaded.lastChange, own.id)}`
								: `Van ${loaded.conventionName}`}
							actions={actions}
							place={loaded.place}
							items={shownParts}
							files={loaded.documents.map((document) => ({
								key: String(document.id),
								name: document.name,
								sub: formatFileSize(document.sizeBytes),
								onOpen: () => openConventionDocument(document),
								onDownload: () => downloadConventionDocument(document),
							}))}
							contact={loaded.contact}
						/>
						{shownParts.length === 0 && (
							<EmptyState
								icon="info"
								title="Nog geen informatie voor deze con"
								text="Zodra de ingang, de bandjes, parkeren en de regels van de con bekend zijn, staan ze hier."
							/>
						)}
					</>
				);
			}}
		</QueryContent>
	);
};

export default ConPractical;
