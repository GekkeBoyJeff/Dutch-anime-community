// ConventionOverview is the "Overzicht" of a convention: its next edition with the files of that edition and what was
// agreed last, and beside them who at DAC keeps the contact, for whoever may change Cons the people at the con, each
// opening their contact, with a button to mail and to call them, what the system counted of the last edition that is
// over, and for whoever may change Cons its newest mail.

import type { ConventionContact, ConventionEdition, LoadedConvention } from '@/data/cons/conventions';
import { useDashboard } from '@/hooks/useDashboard';
import { buildPhoneUrl } from '@/lib/buildPhoneUrl';
import { buildConventionContactUrl, buildConventionUrl } from '@/lib/cons/buildConsUrls';
import { hasEditAccess } from '@/lib/dashboardModules';
import { buildEventPageUrl } from '@/lib/events/buildEventUrls';
import { formatEuros } from '@/lib/formatEuros';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Meta from '@/materials/basics/Meta/Meta';
import type { MetaItem } from '@/materials/basics/Meta/Meta';
import Stack from '@/materials/basics/Stack/Stack';
import Title from '@/materials/basics/Title/Title';
import Card from '@/materials/components/Card/Card';
import ConventionAgreements from '@/materials/dashboard/cons/ConventionAgreements/ConventionAgreements';
import { buildContactKeeperItem } from '@/materials/dashboard/cons/ConventionContacts/ConventionContacts';
import { buildConventionDocumentItem } from '@/materials/dashboard/cons/ConventionDocuments/ConventionDocuments';
import FileList from '@/materials/dashboard/FileList/FileList';
import NumberTile from '@/materials/dashboard/NumberTile/NumberTile';
import type { NumberTileProps } from '@/materials/dashboard/NumberTile/NumberTile';
import PeopleList from '@/materials/dashboard/PeopleList/PeopleList';
import type { PeopleListItem } from '@/materials/dashboard/PeopleList/PeopleList';

export type ConventionOverviewProps = {
	// The convention with its editions, the people around it and what was agreed, as its page loaded it.
	convention: LoadedConvention;
};

// How many lines of what was agreed show, newest first.
const AGREEMENTS_SHOWN = 3;

// How many files of the next edition show, newest first.
const DOCUMENTS_SHOWN = 3;

// The facts of the next edition: its days, and its stand when it is known.
const buildEditionFacts = (days: string, stand: string | undefined): MetaItem[] => {
	const facts: MetaItem[] = [
		{
			icon: 'calendar',
			text: days,
		},
	];

	if (stand) {
		facts.push({
			icon: 'map-pin',
			text: `Stand ${stand}`,
		});
	}

	return facts;
};

const COUNT_FORMAT = new Intl.NumberFormat('nl-NL');

// What the system counted of an edition that is over, a tile each: the members scanned and the staff, its costs when
// any are booked, and its stand when it is known.
const buildEditionTiles = (edition: ConventionEdition): NumberTileProps[] => {
	const tiles: NumberTileProps[] = [];
	const { numbers } = edition;

	if (numbers) {
		tiles.push(
			{
				label: 'Gescande leden',
				value: COUNT_FORMAT.format(numbers.scannedMembers),
			},
			{
				label: 'Staff',
				value: COUNT_FORMAT.format(numbers.staffCount),
			},
		);
	}

	if (numbers?.costsCents !== undefined) {
		tiles.push({
			label: 'Kosten',
			value: formatEuros(numbers.costsCents),
		});
	}

	if (edition.stand) {
		tiles.push({
			label: 'Stand',
			value: edition.stand,
		});
	}

	return tiles;
};

// The row of someone at the con: it opens their contact over the "Overzicht", with a button to mail and one to call
// them for the ways they can be reached.
const buildPersonItem = (person: ConventionContact, conventionId: number): PeopleListItem => {
	const actions: ButtonProps[] = [];

	if (person.email) {
		actions.push({
			variant: 'outline',
			icon: 'mail',
			ariaLabel: `${person.name} mailen`,
			url: `mailto:${person.email}`,
		});
	}

	if (person.phone) {
		actions.push({
			variant: 'outline',
			icon: 'smartphone',
			ariaLabel: `${person.name} bellen`,
			url: buildPhoneUrl(person.phone),
		});
	}

	return {
		key: String(person.id),
		avatar: { name: person.name },
		name: person.name,
		sub: [person.role, person.organisation].filter(Boolean).join(' · '),
		url: buildConventionContactUrl(conventionId, person.id, 'overzicht'),
		actions,
	};
};

const ConventionOverview = ({ convention }: ConventionOverviewProps) => {
	const { modules } = useDashboard();
	// The people at the con and the newest mail are contact data, which only whoever may change Cons sees.
	const canEdit = hasEditAccess(modules, 'cons');
	const { nextEdition, contact, people } = convention;
	const conventionId = convention.convention.id;
	const nextDocuments = convention.documents.filter((document) => document.eventId === nextEdition?.eventId);
	const previousEdition = convention.editions.findLast((edition) => edition.isPast);
	const latestMail = convention.mail[0];

	return (
		<Columns className="convention-overview">
			<Column
				span={{
					default: 12,
					desktop: 7,
				}}
			>
				<Stack>
					<Card
						variant="outline"
						title="Volgende editie"
						link={nextEdition && {
							value: 'Naar de editie',
							url: buildEventPageUrl(nextEdition.eventId),
						}}
					>
						{nextEdition && (
							<div className="convention-overview-edition">
								<Title
									text={nextEdition.name}
									size={3}
									element="h3"
								/>
								<Meta items={buildEditionFacts(nextEdition.days, nextEdition.stand)} />
							</div>
						)}
						{!nextEdition && <p className="body is-small">Nog niet gepland.</p>}
					</Card>
					{nextEdition && (
						<Card
							variant="outline"
							title={`Bestanden van ${nextEdition.name}`}
							link={nextDocuments.length > 0
								? {
									value: `Alle ${nextDocuments.length}`,
									url: buildConventionUrl(conventionId, 'documenten'),
								}
								: undefined}
						>
							{nextDocuments.length > 0 && (
								<FileList items={nextDocuments.slice(0, DOCUMENTS_SHOWN).map((document) => buildConventionDocumentItem(document))} />
							)}
							{nextDocuments.length === 0 && <p className="body is-small">Nog geen bestanden.</p>}
						</Card>
					)}
					<Card
						variant="outline"
						title="Laatst afgesproken"
						link={{
							value: 'Contacten',
							url: buildConventionUrl(conventionId, 'contacten'),
						}}
					>
						<ConventionAgreements items={convention.agreements.slice(0, AGREEMENTS_SHOWN)} />
					</Card>
				</Stack>
			</Column>
			<Column
				span={{
					default: 12,
					desktop: 5,
				}}
			>
				<Stack>
					<Card
						variant="outline"
						title="Bij DAC"
					>
						{contact && <PeopleList items={[buildContactKeeperItem(contact)]} />}
						{!contact && <p className="body is-small">Nog niemand.</p>}
					</Card>
					{canEdit && (
						<Card
							variant="outline"
							title="Contacten"
							link={people.length > 0
								? {
									value: `Alle ${people.length}`,
									url: buildConventionUrl(conventionId, 'contacten'),
								}
								: undefined}
						>
							{people.length > 0 && <PeopleList items={people.map((person) => buildPersonItem(person, conventionId))} />}
							{people.length === 0 && <p className="body is-small">Nog geen contacten bij de con.</p>}
						</Card>
					)}
					<Card
						variant="outline"
						title={previousEdition ? `Vorige keer · ${previousEdition.name}` : 'Vorige keer'}
						link={previousEdition && {
							value: 'Edities',
							url: buildConventionUrl(conventionId, 'edities'),
						}}
					>
						{previousEdition && (
							<Columns>
								{buildEditionTiles(previousEdition).map((tile) => (
									<Column
										key={tile.label}
										span={6}
									>
										<NumberTile
											label={tile.label}
											value={tile.value}
										/>
									</Column>
								))}
							</Columns>
						)}
						{!previousEdition && <p className="body is-small">Nog geen editie geweest.</p>}
					</Card>
					{canEdit && (
						<Card
							variant="outline"
							title="Laatste mail"
							link={{
								value: 'Mail',
								url: buildConventionUrl(conventionId, 'mail'),
							}}
						>
							{latestMail && <PeopleList items={[latestMail]} />}
							{!latestMail && <p className="body is-small">Nog geen mail.</p>}
						</Card>
					)}
				</Stack>
			</Column>
		</Columns>
	);
};

export default ConventionOverview;
