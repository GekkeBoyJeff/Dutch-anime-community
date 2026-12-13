// ConventionOverview is the "Overzicht" of a convention: its next edition and what was agreed last, and beside them who
// at DAC keeps the contact and the people at the con, each with a button to call or mail them.

import type { LoadedConvention } from '@/data/cons/conventions';
import { buildEventPageUrl } from '@/lib/events/buildEventUrls';
import { formatWhen } from '@/lib/formatDates';
import { getFirstName } from '@/lib/members/getFirstName';
import Avatar from '@/materials/basics/Avatar/Avatar';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Meta from '@/materials/basics/Meta/Meta';
import type { MetaItem } from '@/materials/basics/Meta/Meta';
import Stack from '@/materials/basics/Stack/Stack';
import Title from '@/materials/basics/Title/Title';
import Card from '@/materials/components/Card/Card';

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

const ConventionOverview = ({ convention }: ConventionOverviewProps) => {
	const { nextEdition, contact } = convention;
	// The people at the con; a member of DAC on the list keeps the contact for one thing and is not called from here.
	const people = convention.contacts.filter((person) => person.name !== null);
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
						{contact && (
							<div className="convention-overview-person">
								<Avatar src={contact.avatarUrl} />
								<span className="convention-overview-person-text">
									<span className="convention-overview-person-name">{contact.name}</span>
									<span className="body is-small convention-overview-person-sub">Contact met de organisatie</span>
								</span>
							</div>
						)}
						{!contact && <p className="body is-small">Nog niemand.</p>}
					</Card>
					<Card
						variant="outline"
						title="Contacten"
					>
						{people.length > 0 && (
							<ul className="convention-overview-people">
								{people.map((person) => (
									<li
										key={person.id}
										className="convention-overview-person"
									>
										<Avatar name={person.name ?? undefined} />
										<span className="convention-overview-person-text">
											<span className="convention-overview-person-name">{person.name}</span>
											<span className="body is-small convention-overview-person-sub">
												{[person.role, person.organisation].filter(Boolean).join(' · ')}
											</span>
										</span>
										{person.phone && (
											<Button
												variant="outline"
												size="small"
												icon="smartphone"
												ariaLabel={`${person.name} bellen`}
												url={`tel:${person.phone.replace(/[^\d+]/g, '')}`}
											/>
										)}
										{person.email && (
											<Button
												variant="outline"
												size="small"
												icon="mail"
												ariaLabel={`${person.name} mailen`}
												url={`mailto:${person.email}`}
											/>
										)}
									</li>
								))}
							</ul>
						)}
						{people.length === 0 && <p className="body is-small">Nog geen contacten bij de con.</p>}
					</Card>
				</Stack>
			</Column>
		</Columns>
	);
};

export default ConventionOverview;
