// EventTeamOverview is the "Overzicht" tab of a meetup or an online evening, for the event team: how full it is, the
// programme, the facts of the day and where it is shared, or for a draft what it still needs before it can be
// published. The team comes to meetups too, so their own place on the list (SignUpCard) is at the bottom.

import type { LoadedEvent } from '@/data/events/events';
import { buildEventSiteUrl } from '@/lib/events/buildEventUrls';
import { formatContribution } from '@/lib/events/formatContribution';
import { formatDate } from '@/lib/formatDates';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Icon from '@/materials/basics/Icon/Icon';
import IconMark from '@/materials/basics/IconMark/IconMark';
import Link from '@/materials/basics/Link/Link';
import Stack from '@/materials/basics/Stack/Stack';
import Card from '@/materials/components/Card/Card';
import FactList from '@/materials/components/FactList/FactList';
import type { Fact } from '@/materials/components/FactList/FactList';
import CopyLink from '@/materials/dashboard/CopyLink/CopyLink';
import CountBar from '@/materials/dashboard/CountBar/CountBar';
import EventPublishChecklist from '@/materials/dashboard/events/EventPublishChecklist/EventPublishChecklist';
import ProgrammeCard from '@/materials/dashboard/events/ProgrammeCard/ProgrammeCard';
import type { SignUpSheet } from '@/materials/dashboard/events/SignUpCard/SignUpCard';
import SignUpCard from '@/materials/dashboard/events/SignUpCard/SignUpCard';
import type { Tables } from '@/types/database.types';

export type EventTeamOverviewProps = {
	// The meetup or online evening, with its numbers.
	loadedEvent: LoadedEvent;
	// Its programme, in order of time.
	programme: Tables<'programme_items'>[];
	// The names of the hosts, by member id.
	hostNames: Map<number, string>;
	// The exact address, which the event team always reads. Defaults to none: the place shows instead.
	address?: string;
	// Who made the event, the contact on the day. Defaults to none: no "Contact" line.
	contactName?: string;
	// The sign-up sheet that is open, for the team's own signing up (see SignUpCard). Defaults to none: no sheet open.
	signUpSheet?: SignUpSheet;
	// Called with the sign-up sheet to open, or undefined to close it.
	onSignUpSheetChange: (sheet?: SignUpSheet) => void;
};

// "Op de dag": where and when the group meets, what it costs, and who to call.
const buildOnTheDayFacts = (loadedEvent: LoadedEvent, address: string | undefined, contactName: string | undefined): Fact[] => {
	const { event } = loadedEvent;
	const facts: Fact[] = [
		{
			label: 'Verzamelen',
			value: [formatDate(loadedEvent.startsAt, 'time'), address ?? event.place].filter(Boolean).join(', '),
		},
		{
			label: 'Bijdrage',
			value: formatContribution(event.contribution, event.contribution_cents),
		},
	];

	if (contactName) {
		facts.push({
			label: 'Contact',
			value: contactName,
		});
	}

	return facts;
};

// The line under the bar of "Aanmeldingen". With a limit the bar already says how many came, so the line only says
// what it cannot: nobody yet or how many without a limit, the spots offered, the waiting list, and who hears when it is
// full.
const buildSignupsLine = (loadedEvent: LoadedEvent, contactName: string | undefined): string => {
	const { event } = loadedEvent;
	const lines: string[] = [];

	if (loadedEvent.signedUp === 0) {
		lines.push('Nog niemand.');
	} else if (event.signup_limit === null) {
		lines.push(`${loadedEvent.signedUp} aangemeld.`);
	}

	if (loadedEvent.offered > 0) {
		lines.push(loadedEvent.offered === 1 ? '1 plek aangeboden aan de wachtlijst.' : `${loadedEvent.offered} plekken aangeboden aan de wachtlijst.`);
	}

	if (loadedEvent.waiting > 0) {
		lines.push(`${loadedEvent.waiting} op de wachtlijst.`);
	}

	// Whoever made the event gets a notification when its last spot is taken (trigger notify_event_full).
	const isWaitingToFill = event.status === 'published' && event.signup_limit !== null && !loadedEvent.isFull;

	if (isWaitingToFill && event.created_by === loadedEvent.ownMemberId) {
		lines.push('Je krijgt een melding als het vol is.');
	} else if (isWaitingToFill && contactName) {
		lines.push(`${contactName} krijgt een melding als het vol is.`);
	}

	return lines.join(' ');
};

type SharedCardProps = {
	// The event's own page on the site.
	siteUrl: string;
};

// "Gedeeld": the event's address on the site, with "Open" and a button to copy it.
const SharedCard = ({ siteUrl }: SharedCardProps) => (
	<Card
		variant="outline"
		title="Gedeeld"
	>
		<div className="event-team-overview-shared">
			<IconMark
				icon="monitor"
				tone="purple"
				shape="square"
			/>
			<span className="event-team-overview-shared-text">
				<span className="body is-small event-team-overview-shared-title">Op de site</span>
				<span className="body is-caption event-team-overview-shared-sub">{siteUrl.replace(/^https:\/\//, '').replace(/\/$/, '')}</span>
			</span>
			<Link
				value="Open"
				url={siteUrl}
				target="_blank"
			/>
		</div>
		<CopyLink url={siteUrl} />
	</Card>
);

const EventTeamOverview = ({
	loadedEvent,
	programme,
	hostNames,
	address,
	contactName,
	signUpSheet,
	onSignUpSheetChange,
}: EventTeamOverviewProps) => {
	const { event } = loadedEvent;
	const signupsLine = buildSignupsLine(loadedEvent, contactName);

	return (
		<Columns className="event-team-overview">
			<Column
				span={{
					default: 12,
					desktop: 7,
				}}
			>
				<Stack>
					<Card
						variant="outline"
						title="Aanmeldingen"
					>
						{event.signup_limit !== null && (
							<CountBar
								label="Plekken bezet"
								value={loadedEvent.signedUp}
								max={event.signup_limit}
								ariaLabel={`${loadedEvent.signedUp} van ${event.signup_limit} plekken bezet`}
							/>
						)}
						{signupsLine && <p className="body is-small">{signupsLine}</p>}
					</Card>

					<ProgrammeCard
						eventId={event.id}
						items={programme}
						hostNames={hostNames}
					/>
				</Stack>
			</Column>

			<Column
				span={{
					default: 12,
					desktop: 5,
				}}
			>
				<Stack>
					{event.status === 'concept' && (
						<EventPublishChecklist
							kind={event.kind}
							hasWhenAndWhere={Boolean(event.place)}
							hasPhoto={Boolean(event.photo_path)}
							photoName={event.photo_path?.split('/').at(-1)}
							spots={event.signup_limit === null ? 'Geen limiet' : String(event.signup_limit)}
						/>
					)}

					{event.status === 'published' && (
						<>
							<Card
								variant="outline"
								title="Op de dag"
							>
								<FactList items={buildOnTheDayFacts(loadedEvent, address, contactName)} />
							</Card>

							<SharedCard siteUrl={buildEventSiteUrl(event.slug)} />

							<SignUpCard
								loadedEvent={loadedEvent}
								address={address}
								programme={programme}
								sheet={signUpSheet}
								onSheetChange={onSignUpSheetChange}
							/>
						</>
					)}
				</Stack>
			</Column>
		</Columns>
	);
};

export default EventTeamOverview;
