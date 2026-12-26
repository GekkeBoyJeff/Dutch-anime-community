import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import AvatarStack from '@/materials/components/AvatarStack/AvatarStack';
import Card from '@/materials/components/Card/Card';
import FactList from '@/materials/components/FactList/FactList';
import PhotoPlaceholder from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';
import CountBar from '@/materials/dashboard/CountBar/CountBar';
import { formatContribution } from '@/modules/events/lib/describeEvent';
import { getEventPlaceholder } from '@/modules/events/lib/eventKinds';
import ProgrammeCard from '@/modules/events/pages/EventPage/ProgrammeCard/ProgrammeCard';
import SignUpCard from '@/modules/events/pages/EventPage/SignUpCard/SignUpCard';

// "Goed om te weten" for a member: the contribution, what to bring and for which ages, as far as they are filled in.
const buildGoodToKnow = (event) => {
	const facts = [];

	if (event.contribution) {
		facts.push({
			label: 'Bijdrage',
			value: formatContribution(event.contribution, event.contribution_cents),
		});
	}

	if (event.bring_along) {
		facts.push({
			label: 'Meenemen',
			value: event.bring_along,
		});
	}

	if (event.age_note) {
		facts.push({
			label: 'Leeftijd',
			value: event.age_note,
		});
	}

	return facts;
};

// "Wie komt" (no limit) or "Plekken": how full it is, and the faces of the first who signed up, never a name. Without
// faces (outside the Discord server) it says how many signed up.
const WhoComesCard = ({
	// The event, with its limit and how many signed up.
	loaded,
	// The faces of the first who signed up (EventDetails.faces).
	faces,
}) => {
	const { event, signedUp } = loaded;
	const others = faces.length > 0 ? signedUp - faces.length : 0;

	return (
		<Card
			variant="outline"
			title={event.signup_limit === null ? 'Wie komt' : 'Plekken'}
		>
			{event.signup_limit === null && <p className="body is-small">Geen limiet: iedereen kan erbij.</p>}
			{event.signup_limit !== null && (
				<CountBar
					label="Bezet"
					value={loaded.signedUp}
					max={event.signup_limit}
					ariaLabel={`${loaded.signedUp} van ${event.signup_limit} plekken bezet`}
				/>
			)}
			{signedUp === 0 && <p className="body is-small">Nog niemand aangemeld.</p>}
			{signedUp > 0 && (
				<AvatarStack
					items={faces}
					value={[
						others > 0 && `en ${others} ${others === 1 ? 'ander' : 'anderen'}`,
						event.signup_limit === null && `${signedUp} aangemeld`,
					].filter(Boolean).join(' · ') || `${signedUp} aangemeld`}
				/>
			)}
		</Card>
	);
};

/**
 * MemberEventOverview is a member's "Overzicht" of an event: the photo and what it is on the left, the sign-up card,
 * who comes and "Goed om te weten" on the right, and the programme under it. With edit access the event's page shows
 * the team's own overview instead (EventTeamOverview, or ConOverview for a con).
 */
const MemberEventOverview = ({
	// The event with its programme, the faces of who comes, the names of its hosts and the address.
	details,
	// The sign-up sheet that is open, a sheet of SignUpCard.
	signUpSheet,
	// Called with the sign-up sheet to open, or undefined to close it.
	onSignUpSheetChange,
}) => {
	const { loaded, programme, faces, names, address, edition } = details;
	const { event } = loaded;
	const goodToKnow = buildGoodToKnow(event);

	return (
		<Columns className="member-event-overview">
			<Column
				span={{ desktop: 8 }}
				className="member-event-overview-main"
			>
				<PhotoPlaceholder
					media={loaded.photoUrl ? { src: loaded.photoUrl, isEager: true } : undefined}
					name={getEventPlaceholder(event.kind)}
					ratio="16by10"
				/>
				{(event.description ?? event.short_description) && (
					<p className="body is-large">{event.description ?? event.short_description}</p>
				)}
			</Column>

			<Column
				span={{ desktop: 4 }}
				className="member-event-overview-side"
			>
				<SignUpCard
					loadedEvent={loaded}
					address={address}
					programme={programme}
					sheet={signUpSheet}
					onSheetChange={onSignUpSheetChange}
				/>

				<WhoComesCard
					loaded={loaded}
					faces={faces}
				/>

				{goodToKnow.length > 0 && (
					<Card
						variant="outline"
						title="Goed om te weten"
					>
						<FactList items={goodToKnow} />
					</Card>
				)}
			</Column>

			<Column span={{ desktop: 8 }}>
				<ProgrammeCard
					eventId={event.id}
					items={programme}
					days={edition?.days}
					hostNames={names}
				/>
			</Column>
		</Columns>
	);
};

export default MemberEventOverview;
