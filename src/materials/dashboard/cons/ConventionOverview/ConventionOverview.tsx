// ConventionOverview is the "Overzicht" of a convention: its next edition and what was agreed last, and beside them who
// at DAC keeps the contact and the people at the con, each opening their contact, with a button to mail and to call
// them.

import type { ConventionContact, LoadedConvention } from '@/data/cons/conventions';
import { buildPhoneUrl } from '@/lib/buildPhoneUrl';
import { buildConventionContactUrl, buildConventionUrl } from '@/lib/cons/buildConsUrls';
import { buildEventPageUrl } from '@/lib/events/buildEventUrls';
import { formatWhen } from '@/lib/formatDates';
import { getFirstName } from '@/lib/members/getFirstName';
import Avatar from '@/materials/basics/Avatar/Avatar';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Meta from '@/materials/basics/Meta/Meta';
import type { MetaItem } from '@/materials/basics/Meta/Meta';
import Stack from '@/materials/basics/Stack/Stack';
import Title from '@/materials/basics/Title/Title';
import Card from '@/materials/components/Card/Card';
import { buildContactKeeperItem } from '@/materials/dashboard/cons/ConventionContacts/ConventionContacts';
import PeopleList from '@/materials/dashboard/PeopleList/PeopleList';
import type { PeopleListItem } from '@/materials/dashboard/PeopleList/PeopleList';

export type ConventionOverviewProps = {
	// The convention with its editions, the people around it and what was agreed, as its page loaded it.
	convention: LoadedConvention;
};

// How many lines of what was agreed show, newest first.
const AGREEMENTS_SHOWN = 3;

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
	const { nextEdition, contact, people } = convention;
	const conventionId = convention.convention.id;
	const agreements = convention.agreements.slice(0, AGREEMENTS_SHOWN);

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
					<Card
						variant="outline"
						title="Laatst afgesproken"
					>
						{agreements.length > 0 && (
							<ul className="convention-overview-agreements">
								{agreements.map((agreement) => (
									<li
										key={agreement.id}
										className="convention-overview-agreement"
									>
										<Avatar
											src={agreement.writer?.avatarUrl}
											size={32}
										/>
										<span className="convention-overview-agreement-text">
											<span className="body is-caption convention-overview-agreement-meta">
												{[agreement.writer && getFirstName(agreement.writer.name), formatWhen(agreement.createdAt, 'day')].filter(Boolean).join(' · ')}
											</span>
											<span className="body is-small">{agreement.text}</span>
										</span>
									</li>
								))}
							</ul>
						)}
						{agreements.length === 0 && <p className="body is-small">Nog niets afgesproken.</p>}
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
				</Stack>
			</Column>
		</Columns>
	);
};

export default ConventionOverview;
