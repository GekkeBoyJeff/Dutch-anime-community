// ConPractical is "Praktisch" of a con under Evenementen: its convention's Praktisch as this member may read it, with
// when it was changed last. Without Cons the staff and the event team read the parts marked for the staff, the
// edition's files for the staff and who at DAC to ask about the con; with Cons every part shows with its tag, and with
// edit access the way to change it in Cons. It loads itself, beside the con.

import { useQuery } from '@tanstack/react-query';

import { downloadConventionDocument, openConventionDocument } from '@/data/cons/documents';
import { editionPracticalQuery } from '@/data/cons/practicalParts';
import type { LoadedEditionPractical } from '@/data/cons/practicalParts';
import { useDashboard } from '@/hooks/useDashboard';
import { buildConventionUrl } from '@/lib/cons/buildConsUrls';
import { STAFF_TAG } from '@/lib/cons/staffTag';
import type { Access } from '@/lib/dashboardModules';
import { formatShortDay } from '@/lib/formatDates';
import { formatFileSize } from '@/lib/formatFileSize';
import { getFirstName } from '@/lib/members/getFirstName';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Card from '@/materials/components/Card/Card';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import ConventionPractical from '@/materials/dashboard/cons/ConventionPractical/ConventionPractical';
import FileList from '@/materials/dashboard/FileList/FileList';
import PeopleList from '@/materials/dashboard/PeopleList/PeopleList';
import QueryContent from '@/materials/dashboard/QueryContent/QueryContent';

export type ConPracticalProps = {
	// The con under Evenementen, whose files for the staff show.
	eventId: number;
	// The convention it is an edition of, whose Praktisch shows.
	conventionId: number;
	// The viewer's access to Cons: with any, every part shows with its tag and without the files and who to ask, which
	// Cons has itself; with edit access also "Aanpassen in Cons".
	consAccess: Access;
};

// The line on top: where Praktisch comes from and who changed it last, "jou" when it was the viewer. With Cons it says
// that it holds for every edition, because there it is changed for all of them.
const formatSourceLine = (practical: LoadedEditionPractical, hasCons: boolean, ownMemberId: number): string => {
	const source = hasCons ? `Van ${practical.conventionName}, voor alle edities` : `Van ${practical.conventionName}`;
	const { lastChange } = practical;

	if (!lastChange) {
		return source;
	}

	const day = formatShortDay(lastChange.at);

	if (lastChange.memberId === ownMemberId) {
		return `${source} · bijgewerkt door jou op ${day}`;
	}

	if (lastChange.person) {
		return `${source} · bijgewerkt door ${getFirstName(lastChange.person.name)} op ${day}`;
	}

	return `${source} · bijgewerkt op ${day}`;
};

type ConPracticalContentProps = {
	// The loaded Praktisch of the edition.
	practical: LoadedEditionPractical;
	// The convention, for "Aanpassen in Cons".
	conventionId: number;
	// The viewer's access to Cons.
	consAccess: Access;
	// The viewer's member id, to say "jou".
	ownMemberId: number;
};

// The loaded tab: the line on top, the parts, and without Cons the files for the staff and who to ask.
const ConPracticalContent = ({
	practical,
	conventionId,
	consAccess,
	ownMemberId,
}: ConPracticalContentProps) => {
	const hasCons = consAccess !== 'none';
	const { contact, documents } = practical;

	return (
		<>
			<ConventionPractical
				icon="ticket"
				text={formatSourceLine(practical, hasCons, ownMemberId)}
				action={consAccess === 'edit'
					? {
						value: 'Aanpassen in Cons',
						icon: 'arrow-up-right',
						iconPosition: 'end',
						url: buildConventionUrl(conventionId, 'praktisch'),
					}
					: undefined}
				items={practical.parts.map((part) => ({
					id: part.id,
					title: part.title,
					icon: part.icon,
					facts: part.facts,
					tag: hasCons && part.isForStaff ? STAFF_TAG : undefined,
				}))}
			/>
			{practical.parts.length === 0 && (
				<EmptyState
					icon="info"
					title="Nog niets praktisch voor deze con"
					text="Zodra de ingang, de bandjes, parkeren en de regels van de con bekend zijn, staan ze hier."
				/>
			)}
			{!hasCons && (documents.length > 0 || contact) && (
				<Columns>
					{documents.length > 0 && (
						<Column
							span={{
								default: 12,
								desktop: 6,
							}}
						>
							<Card
								variant="outline"
								title="Bestanden"
							>
								<FileList
									items={documents.map((document) => ({
										key: String(document.id),
										name: document.name,
										sub: formatFileSize(document.sizeBytes),
										onOpen: () => openConventionDocument(document),
										onDownload: () => downloadConventionDocument(document),
									}))}
								/>
							</Card>
						</Column>
					)}
					{contact && (
						<Column
							span={{
								default: 12,
								desktop: 6,
							}}
						>
							<Card
								variant="outline"
								title="Vragen over de con"
							>
								<PeopleList
									items={[
										{
											key: 'contact',
											avatar: { src: contact.avatarUrl },
											name: contact.name,
											sub: 'Regelt het contact met de con; vraag het in Discord',
										},
									]}
								/>
							</Card>
						</Column>
					)}
				</Columns>
			)}
		</>
	);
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
			failedText="Praktisch van deze con is niet geladen."
		>
			{(loadedPractical) => (
				<ConPracticalContent
					practical={loadedPractical}
					conventionId={conventionId}
					consAccess={consAccess}
					ownMemberId={own.id}
				/>
			)}
		</QueryContent>
	);
};

export default ConPractical;
