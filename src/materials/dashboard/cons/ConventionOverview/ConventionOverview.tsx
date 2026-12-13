// ConventionOverview is the "Overzicht" of a convention: its next edition with the files of that edition and what was
// agreed last, and beside them who at DAC keeps the contact, for whoever may change Cons the people at the con, each
// opening their contact, with a button to mail and to call them, what the system counted of the last edition that is
// over, and for whoever may change Cons its newest mail. On a phone it shows only the next edition, the people at the
// con and the files, in that order.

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
import Link from '@/materials/basics/Link/Link';
import Meta from '@/materials/basics/Meta/Meta';
import type { MetaItem } from '@/materials/basics/Meta/Meta';
import Stack from '@/materials/basics/Stack/Stack';
import Title from '@/materials/basics/Title/Title';
import Card from '@/materials/components/Card/Card';
import type { Fact } from '@/materials/components/FactList/FactList';
import ConventionAgreements from '@/materials/dashboard/cons/ConventionAgreements/ConventionAgreements';
import { buildContactKeeperItem } from '@/materials/dashboard/cons/ConventionContacts/ConventionContacts';
import { buildConventionDocumentItem } from '@/materials/dashboard/cons/ConventionDocuments/ConventionDocuments';
import FileList from '@/materials/dashboard/FileList/FileList';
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

const COUNT_FORMAT = new Intl.NumberFormat('nl-NL');

// The facts of the next edition: its days, its stand when it is known, and how many are on its staff.
const buildEditionFacts = (edition: ConventionEdition): MetaItem[] => {
	const facts: MetaItem[] = [
		{
			icon: 'calendar',
			text: edition.days,
		},
	];

	if (edition.stand) {
		facts.push({
			icon: 'map-pin',
			text: `Stand ${edition.stand}`,
		});
	}

	if (edition.numbers) {
		facts.push({
			icon: 'users',
			text: `${COUNT_FORMAT.format(edition.numbers.staffCount)} staff`,
		});
	}

	return facts;
};

// What the system counted of an edition that is over, each number with what it counts ("601", "gescande leden"): the
// members scanned and the staff, its costs when any are booked, and its stand when it is known.
const buildEditionNumbers = (edition: ConventionEdition): Fact[] => {
	const editionNumbers: Fact[] = [];
	const { numbers } = edition;

	if (numbers) {
		editionNumbers.push(
			{
				label: 'gescande leden',
				value: COUNT_FORMAT.format(numbers.scannedMembers),
			},
			{
				label: 'staff',
				value: COUNT_FORMAT.format(numbers.staffCount),
			},
		);
	}

	if (numbers?.costsCents !== undefined) {
		editionNumbers.push({
			label: 'kosten',
			value: formatEuros(numbers.costsCents),
		});
	}

	if (edition.stand) {
		editionNumbers.push({
			label: 'stand',
			value: edition.stand,
		});
	}

	return editionNumbers;
};

// The row of someone at the con: it opens their contact over the "Overzicht", with a round button to mail and one to
// call them for the ways they can be reached.
const buildPersonItem = (person: ConventionContact, conventionId: number): PeopleListItem => {
	const actions: ButtonProps[] = [];

	if (person.email) {
		actions.push({
			variant: 'outline',
			size: 'small',
			icon: 'mail',
			ariaLabel: `${person.name} mailen`,
			url: `mailto:${person.email}`,
		});
	}

	if (person.phone) {
		actions.push({
			variant: 'outline',
			size: 'small',
			icon: 'phone',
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

// The sections stand without cards, the side column beyond a line. On a phone the two columns become one list, which
// leaves out what was agreed, who at DAC keeps the contact, the last edition and the newest mail, and puts the files
// last.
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
					desktop: 8,
				}}
			>
				<Stack>
					<Card
						variant="inset"
						ariaLabel="Volgende editie"
					>
						<div className="convention-overview-next">
							<div className="convention-overview-next-text">
								<Title
									text="Volgende editie"
									size="caption-caps"
									element="h2"
								/>
								{nextEdition && (
									<Title
										text={nextEdition.name}
										size={3}
										element="p"
									/>
								)}
								{nextEdition && <Meta items={buildEditionFacts(nextEdition)} />}
								{!nextEdition && <p className="body is-small">Nog niet gepland.</p>}
							</div>
							{nextEdition && (
								<Link
									value="Naar de editie"
									url={buildEventPageUrl(nextEdition.eventId)}
									icon="chevron-right"
								/>
							)}
						</div>
					</Card>
					{nextEdition && (
						<Card
							variant="plain"
							className="is-last"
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
						variant="plain"
						className="is-hidden"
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
					desktop: 4,
				}}
				className="convention-overview-side"
			>
				<Stack>
					<Card
						variant="plain"
						className="is-hidden"
						title="Bij DAC"
					>
						{contact && <PeopleList items={[buildContactKeeperItem(contact)]} />}
						{!contact && <p className="body is-small">Nog niemand.</p>}
					</Card>
					{canEdit && (
						<Card
							variant="plain"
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
						variant="plain"
						className="is-hidden"
						title={previousEdition ? `Vorige keer · ${previousEdition.name}` : 'Vorige keer'}
						link={previousEdition && {
							value: 'Edities',
							url: buildConventionUrl(conventionId, 'edities'),
						}}
					>
						{previousEdition && (
							<dl className="convention-overview-numbers">
								{buildEditionNumbers(previousEdition).map((editionNumber) => (
									<div
										key={editionNumber.label}
										className="convention-overview-number"
									>
										<dt className="body is-caption convention-overview-number-label">{editionNumber.label}</dt>
										<dd className="convention-overview-number-value">{editionNumber.value}</dd>
									</div>
								))}
							</dl>
						)}
						{!previousEdition && <p className="body is-small">Nog geen editie geweest.</p>}
					</Card>
					{canEdit && (
						<Card
							variant="plain"
							className="is-hidden"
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
