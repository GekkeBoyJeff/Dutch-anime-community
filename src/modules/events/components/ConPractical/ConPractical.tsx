// ConPractical is "Informatie" of a con under Evenementen: its convention's Informatie, which the staff of every
// edition reads whole, with when it was changed last, then the edition's files for the staff and who at DAC to ask about
// the con, each a row in the same way. With edit access to Cons, "Aanpassen in Cons" leads to where it is changed. It
// loads itself, beside the con.

import { useQuery } from '@tanstack/react-query';

import { useDashboard } from '@/hooks/useDashboard';
import type { Access } from '@/lib/dashboardModules';
import { formatFileSize } from '@/lib/formatFileSize';
import { buildConventionUrl } from '@/lib/urls/buildConsUrls';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import QueryContent from '@/materials/dashboard/QueryContent/QueryContent';
import ConventionPractical from '@/modules/cons/components/ConventionPractical/ConventionPractical';
import { downloadConventionDocument, openConventionDocument } from '@/modules/cons/data/documents';
import { editionPracticalQuery } from '@/modules/cons/data/practicalParts';
import { formatPracticalChange } from '@/modules/cons/lib/formatPracticalChange';

export type ConPracticalProps = {
	// The con under Evenementen, whose files for the staff show.
	eventId: number;
	// The convention it is an edition of, whose Informatie shows.
	conventionId: number;
	// The viewer's access to Cons: with edit access "Aanpassen in Cons" shows.
	consAccess: Access;
};

const ConPractical = ({
	eventId,
	conventionId,
	consAccess,
}: ConPracticalProps) => {
	const { own } = useDashboard();
	const practical = useQuery(editionPracticalQuery(conventionId, eventId));

	return (
		<QueryContent
			query={practical}
			failedText="De informatie van deze con is niet geladen."
		>
			{(loaded) => (
				<>
					<ConventionPractical
						text={loaded.lastChange
							? `Van ${loaded.conventionName} · ${formatPracticalChange(loaded.lastChange, own.id)}`
							: `Van ${loaded.conventionName}`}
						action={consAccess === 'edit'
							? {
								value: 'Aanpassen in Cons',
								icon: 'arrow-up-right',
								iconPosition: 'end',
								url: buildConventionUrl(conventionId, 'informatie'),
							}
							: undefined}
						place={loaded.place}
						items={loaded.parts}
						files={loaded.documents.map((document) => ({
							key: String(document.id),
							name: document.name,
							sub: formatFileSize(document.sizeBytes),
							onOpen: () => openConventionDocument(document),
							onDownload: () => downloadConventionDocument(document),
						}))}
						contact={loaded.contact}
					/>
					{loaded.parts.length === 0 && (
						<EmptyState
							icon="info"
							title="Nog geen informatie voor deze con"
							text="Zodra de ingang, de bandjes, parkeren en de regels van de con bekend zijn, staan ze hier."
						/>
					)}
				</>
			)}
		</QueryContent>
	);
};

export default ConPractical;
