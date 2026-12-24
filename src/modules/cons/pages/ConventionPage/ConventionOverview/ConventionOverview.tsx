import { PHONE_QUERY } from '@/design-system/breakpoints.mjs';
import { useDashboard } from '@/hooks/useDashboard';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { buildPhoneUrl } from '@/lib/buildPhoneUrl';
import { hasEditAccess } from '@/lib/dashboardModules';
import { formatCount } from '@/lib/formatCount';
import { formatEuros } from '@/lib/formatEuros';
import { buildConventionContactUrl, buildConventionUrl } from '@/lib/urls/buildConsUrls';
import { buildEventPageUrl } from '@/lib/urls/buildEventUrls';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Link from '@/materials/basics/Link/Link';
import Meta from '@/materials/basics/Meta/Meta';
import type { MetaItem } from '@/materials/basics/Meta/Meta';
import Stack from '@/materials/basics/Stack/Stack';
import Title from '@/materials/basics/Title/Title';
import Card from '@/materials/components/Card/Card';
import FactList from '@/materials/components/FactList/FactList';
import type { Fact } from '@/materials/components/FactList/FactList';
import ListItem from '@/materials/components/ListItem/ListItem';
import type { KeyedListItem } from '@/materials/components/ListItem/ListItem';
import FileList from '@/materials/dashboard/FileList/FileList';
import type { ConventionContact, ConventionEdition, LoadedConvention } from '@/modules/cons/data/conventions';
import { formatConventionActivities, getConventionActivities } from '@/modules/cons/lib/conventionActivities';
import { formatEditionsPerYear } from '@/modules/cons/lib/describeConventionEditions';
import ConventionAgreements from '@/modules/cons/pages/ConventionPage/ConventionAgreements/ConventionAgreements';
import { buildContactKeeperItem } from '@/modules/cons/pages/ConventionPage/ConventionContacts/ConventionContacts';
import { buildConventionDocumentItem } from '@/modules/cons/pages/ConventionPage/ConventionDocuments/ConventionDocuments';

export type ConventionOverviewProps = {
	// The convention with its editions, the people around it and what was agreed, as its page loaded it.
	convention: LoadedConvention;
};

// How many lines of what was agreed show, newest first.
const AGREEMENTS_SHOWN = 3;

// How many files of the next edition show, newest first.
const DOCUMENTS_SHOWN = 3;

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
			text: `${formatCount(edition.numbers.staffCount)} staff`,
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
				value: formatCount(numbers.scannedMembers),
			},
			{
				label: 'staff',
				value: formatCount(numbers.staffCount),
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
const buildPersonItem = (person: ConventionContact, conventionId: number): KeyedListItem => {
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
		title: person.name,
		sub: [person.role, person.organisation].filter(Boolean).join(' · '),
		url: buildConventionContactUrl(conventionId, person.id, 'overzicht'),
		actions,
	};
};

// The address of a con's site as it was typed ("dutchcomiccon.com"), for a link.
const buildWebsiteUrl = (website: string): string => (/^https?:\/\//.test(website) ? website : `https://${website}`);

// What the header says on a wider screen: what DAC does there, where it is, how often it comes back, its site, and who
// at DAC keeps the contact.
const buildConventionFacts = ({ convention, contact }: LoadedConvention): Fact[] => {
	const facts: Fact[] = [
		{
			label: 'Wat DAC er doet',
			value: formatConventionActivities(getConventionActivities(convention)),
		},
		{
			label: 'Waar',
			value: convention.place,
		},
		{
			label: 'Hoe vaak',
			value: formatEditionsPerYear(convention.editions_per_year),
		},
	];

	if (convention.website) {
		facts.push({
			label: 'Website',
			value: convention.website,
			url: buildWebsiteUrl(convention.website),
		});
	}

	if (contact) {
		facts.push({
			label: 'Bij DAC',
			value: contact.name,
		});
	}

	return facts;
};

type OverviewCardProps = ConventionOverviewProps & {
	// How the card looks: 'plain' beside the others from a tablet up, 'inset' on a phone, its rows in a cream card.
	variant: 'plain' | 'inset';
};

// The people at the con, each opening their contact, with the way to all of them.
const PeopleCard = ({
	convention,
	variant,
}: OverviewCardProps) => {
	const { people } = convention;
	const conventionId = convention.convention.id;

	return (
		<Card
			variant={variant}
			title="Contacten"
			link={people.length > 0
				? {
					value: `Alle ${people.length}`,
					url: buildConventionUrl(conventionId, 'contacten'),
				}
				: undefined}
		>
			{people.length > 0 && (
				<ul>
					{people.map((person) => buildPersonItem(person, conventionId)).map(({ key, ...item }) => (
						<ListItem
							key={key}
							{...item}
						/>
					))}
				</ul>
			)}
			{people.length === 0 && <p className="body is-small">Nog geen contacten bij de con.</p>}
		</Card>
	);
};

// The newest files of the next edition, with the way to all of them.
const EditionFilesCard = ({
	convention,
	variant,
}: OverviewCardProps) => {
	const { nextEdition, documents } = convention;
	const editionDocuments = documents.filter((document) => document.eventId === nextEdition?.eventId);

	return (
		<Card
			variant={variant}
			title={`Bestanden van ${nextEdition?.name}`}
			link={editionDocuments.length > 0
				? {
					value: `Alle ${editionDocuments.length}`,
					url: buildConventionUrl(convention.convention.id, 'documenten'),
				}
				: undefined}
		>
			{editionDocuments.length > 0 && (
				<FileList items={editionDocuments.slice(0, DOCUMENTS_SHOWN).map((document) => buildConventionDocumentItem(document))} />
			)}
			{editionDocuments.length === 0 && <p className="body is-small">Nog geen bestanden.</p>}
		</Card>
	);
};

type PhoneOverviewProps = ConventionOverviewProps & {
	// Whether the viewer may change Cons, and so sees the people at the con.
	canEdit: boolean;
};

// The "Overzicht" on a phone: the next edition as a card that opens it, then each part under its heading.
const PhoneOverview = ({
	convention,
	canEdit,
}: PhoneOverviewProps) => {
	const { nextEdition } = convention;

	return (
		<Stack className="convention-overview">
			<Card
				variant="filled"
				ariaLabel="Volgende editie"
			>
				<div className="convention-overview-next">
					<div className="convention-overview-next-text">
						<p className="body is-caption convention-overview-next-label">Volgende editie</p>
						{nextEdition && (
							<h2 className="title is-h3">
								<Interactive
									value={nextEdition.name}
									url={buildEventPageUrl(nextEdition.eventId)}
								/>
							</h2>
						)}
						<p className="body is-small">
							{nextEdition
								? [nextEdition.days, nextEdition.stand && `stand ${nextEdition.stand}`].filter(Boolean).join(' · ')
								: 'Nog niet gepland.'}
						</p>
					</div>
					{nextEdition && <Icon name="chevron-right" />}
				</div>
			</Card>
			{canEdit && (
				<PeopleCard
					variant="inset"
					convention={convention}
				/>
			)}
			<Card
				variant="inset"
				title="Over de con"
			>
				<FactList
					variant="stacked"
					items={buildConventionFacts(convention)}
				/>
			</Card>
			{nextEdition && (
				<EditionFilesCard
					variant="inset"
					convention={convention}
				/>
			)}
		</Stack>
	);
};

/**
 * ConventionOverview is the "Overzicht" of a convention: its next edition with the files of that edition and what was
 * agreed last, and beside them who at DAC keeps the contact, for whoever may change Cons the people at the con, each
 * opening their contact, with a button to mail and to call them, what the system counted of the last edition that is
 * over, and for whoever may change Cons its newest mail. On a phone it is one column of cream cards: the next edition,
 * the people at the con, what the header says on a wider screen, and the files.
 *
 * From a tablet up the sections stand without cards, the side column beyond a line.
 */
const ConventionOverview = ({ convention }: ConventionOverviewProps) => {
	const { modules } = useDashboard();
	const isPhone = useMediaQuery(PHONE_QUERY);
	// The people at the con and the newest mail are contact data, which only whoever may change Cons sees.
	const canEdit = hasEditAccess(modules, 'cons');
	const { nextEdition, contact } = convention;
	const conventionId = convention.convention.id;
	const previousEdition = convention.editions.findLast((edition) => edition.isPast);
	const latestMail = convention.mail[0];

	if (isPhone) {
		return (
			<PhoneOverview
				convention={convention}
				canEdit={canEdit}
			/>
		);
	}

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
						<EditionFilesCard
							variant="plain"
							convention={convention}
						/>
					)}
					<Card
						variant="plain"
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
						title="Bij DAC"
					>
						{contact && (
							<ul>
								<ListItem {...buildContactKeeperItem(contact)} />
							</ul>
						)}
						{!contact && <p className="body is-small">Nog niemand.</p>}
					</Card>
					{canEdit && (
						<PeopleCard
							variant="plain"
							convention={convention}
						/>
					)}
					<Card
						variant="plain"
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
							title="Laatste mail"
							link={{
								value: 'Mail',
								url: buildConventionUrl(conventionId, 'mail'),
							}}
						>
							{latestMail && (
								<ul>
									<ListItem {...latestMail} />
								</ul>
							)}
							{!latestMail && <p className="body is-small">Nog geen mail.</p>}
						</Card>
					)}
				</Stack>
			</Column>
		</Columns>
	);
};

export default ConventionOverview;
