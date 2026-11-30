import { buildEventSiteUrl } from '@/lib/loadEvents';
import type { LoadedEvent } from '@/lib/loadEvents';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Icon from '@/materials/basics/Icon/Icon';
import Link from '@/materials/basics/Link/Link';
import Progress from '@/materials/basics/Progress/Progress';
import FactList from '@/materials/components/FactList/FactList';
import type { Fact } from '@/materials/components/FactList/FactList';
import CopyLink from '@/materials/dashboard/CopyLink/CopyLink';
import type { Database } from '@/types/database.types';

import PublishChecklist from '../PublishChecklist';

import ProgrammeCard from './ProgrammeCard';
import type { SignUpSheet } from './SignUpCard';
import SignUpCard from './SignUpCard';

// The "Overzicht" tab of a meetup or an online evening, for the event team: how full it is, the programme, the facts
// of the day and where it is shared, or for a concept what it still needs before it can be published. The team comes
// to meetups too, so their own place on the list (SignUpCard) is at the bottom.

type ProgrammeItem = Database['public']['Tables']['programme_items']['Row'];

type EventTeamOverviewProps = {
	// The meetup or online evening, with its numbers.
	loadedEvent: LoadedEvent;
	// Its programme, in order of time.
	programme: ProgrammeItem[];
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
	// Called after signing up or cancelling, so the page loads the new numbers.
	onChange: () => void;
};

const TIME_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	hour: '2-digit',
	minute: '2-digit',
});

const EventTeamOverview = ({
	loadedEvent,
	programme,
	hostNames,
	address,
	contactName,
	signUpSheet,
	onSignUpSheetChange,
	onChange,
}: EventTeamOverviewProps) => {
	const { event } = loadedEvent;
	const siteUrl = buildEventSiteUrl(event.slug);
	const onTheDay: Fact[] = [
		{
			label: 'Verzamelen',
			value: [TIME_FORMAT.format(loadedEvent.startsAt), address ?? event.place].filter(Boolean).join(', '),
		},
		{
			label: 'Bijdrage',
			value: event.contribution ?? 'Gratis',
		},
	];

	if (contactName) {
		onTheDay.push({
			label: 'Contact',
			value: contactName,
		});
	}

	// The line under the bar. With a limit the bar already says how many came, so the line only says what it cannot.
	const signupsLine: string[] = [];

	if (loadedEvent.signedUp === 0) {
		signupsLine.push('Nog niemand.');
	} else if (event.signup_limit === null) {
		signupsLine.push(`${loadedEvent.signedUp} aangemeld.`);
	}

	if (loadedEvent.offered > 0) {
		signupsLine.push(loadedEvent.offered === 1 ? '1 plek aangeboden aan de wachtlijst.' : `${loadedEvent.offered} plekken aangeboden aan de wachtlijst.`);
	}

	if (loadedEvent.waiting > 0) {
		signupsLine.push(`${loadedEvent.waiting} op de wachtlijst.`);
	}

	// Whoever made the event gets a notification when its last spot is taken (trigger notify_event_full).
	const isWaitingToFill = event.status === 'published' && event.signup_limit !== null && !loadedEvent.isFull;

	if (isWaitingToFill && event.created_by === loadedEvent.ownMemberId) {
		signupsLine.push('Je krijgt een melding als het vol is.');
	} else if (isWaitingToFill && contactName) {
		signupsLine.push(`${contactName} krijgt een melding als het vol is.`);
	}

	return (
		<Columns className="event-team-overview">
			<Column
				span={{
					default: 12,
					desktop: 7,
				}}
				className="event-team-overview-part"
			>
				<section className="event-page-card">
					<h2 className="title is-h4">Aanmeldingen</h2>
					{event.signup_limit !== null && (
						<div className="event-places">
							<p className="event-places-count">
								<span className="body is-small">Plekken bezet</span>
								<span>
									<strong>{loadedEvent.signedUp}</strong>
									{` / ${event.signup_limit}`}
								</span>
							</p>
							<Progress
								value={Math.min(loadedEvent.signedUp, event.signup_limit)}
								max={event.signup_limit}
								ariaLabel={`${loadedEvent.signedUp} van ${event.signup_limit} plekken bezet`}
							/>
						</div>
					)}
					{signupsLine.length > 0 && <p className="body is-small">{signupsLine.join(' ')}</p>}
				</section>

				<ProgrammeCard
					eventId={event.id}
					items={programme}
					hostNames={hostNames}
				/>
			</Column>

			<Column
				span={{
					default: 12,
					desktop: 5,
				}}
				className="event-team-overview-part"
			>
				{event.status === 'concept' && (
					<PublishChecklist
						kind={event.kind}
						hasWhenAndWhere={Boolean(event.place)}
						hasPhoto={Boolean(event.photo_path)}
						photoName={event.photo_path?.split('/').at(-1)}
						spots={event.signup_limit === null ? 'Geen limiet' : String(event.signup_limit)}
					/>
				)}

				{event.status === 'published' && (
					<>
						<section className="event-page-card">
							<h2 className="title is-h4">Op de dag</h2>
							<FactList items={onTheDay} />
						</section>

						<section className="event-page-card">
							<h2 className="title is-h4">Gedeeld</h2>
							<div className="event-team-overview-shared">
								<span className="event-team-overview-shared-icon">
									<Icon name="monitor" />
								</span>
								<span className="event-team-overview-shared-text">
									<span className="body is-small event-team-overview-shared-title">Op de site</span>
									<span className="body is-caption">{siteUrl.replace(/^https:\/\//, '').replace(/\/$/, '')}</span>
								</span>
								<Link
									value="Open"
									url={siteUrl}
									target="_blank"
								/>
							</div>
							<CopyLink url={siteUrl} />
						</section>

						<SignUpCard
							loadedEvent={loadedEvent}
							address={address}
							programme={programme}
							sheet={signUpSheet}
							onSheetChange={onSignUpSheetChange}
							onChange={onChange}
						/>
					</>
				)}
			</Column>
		</Columns>
	);
};

export default EventTeamOverview;
