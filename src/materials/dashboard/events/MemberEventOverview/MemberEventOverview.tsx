// MemberEventOverview is a member's "Overzicht" of an event: the photo and what it is on the left, the sign-up card,
// who comes and "Goed om te weten" on the right, and the programme under it.

import type { EventDetails, LoadedEvent } from '@/data/events/events';
import { formatContribution } from '@/lib/events/formatContribution';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Media from '@/materials/basics/Media/Media';
import AvatarStack from '@/materials/components/AvatarStack/AvatarStack';
import Card from '@/materials/components/Card/Card';
import FactList from '@/materials/components/FactList/FactList';
import type { Fact } from '@/materials/components/FactList/FactList';
import PhotoPlaceholder from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';
import CountBar from '@/materials/dashboard/CountBar/CountBar';
import ProgrammeCard from '@/materials/dashboard/events/ProgrammeCard/ProgrammeCard';
import type { SignUpSheet } from '@/materials/dashboard/events/SignUpCard/SignUpCard';
import SignUpCard from '@/materials/dashboard/events/SignUpCard/SignUpCard';
import type { SignupPerson } from '@/materials/dashboard/events/SignupList/SignupList';

// How many faces show beside "en 9 anderen".
const FACE_COUNT = 5;

// "Goed om te weten" for a member: the contribution, what to bring and for which ages, as far as they are filled in.
const buildGoodToKnow = (event: LoadedEvent['event']): Fact[] => {
	const facts: Fact[] = [];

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

type WhoComesCardProps = {
	// The event, with its limit and how many signed up.
	loaded: LoadedEvent;
	// Everyone on its list.
	people: SignupPerson[];
};

// "Wie komt" (no limit) or "Plekken": how full it is, and the first faces of who signed up.
const WhoComesCard = ({
	loaded,
	people,
}: WhoComesCardProps) => {
	const { event } = loaded;
	const signedUp = people.filter((person) => person.status === 'signed_up');
	const faces = signedUp.slice(0, FACE_COUNT).map((person) => ({
		src: person.avatarUrl,
	}));
	const others = signedUp.length - faces.length;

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
			{signedUp.length === 0 && <p className="body is-small">Nog niemand aangemeld.</p>}
			{signedUp.length > 0 && (
				<AvatarStack
					items={faces}
					value={[
						others > 0 && `en ${others} ${others === 1 ? 'ander' : 'anderen'}`,
						event.signup_limit === null && `${signedUp.length} aangemeld`,
					].filter(Boolean).join(' · ') || `${signedUp.length} aangemeld`}
				/>
			)}
		</Card>
	);
};

export type MemberEventOverviewProps = {
	// The event with its programme, its list, the names and the address.
	details: EventDetails;
	// The sign-up sheet that is open. Defaults to none.
	signUpSheet?: SignUpSheet;
	// Called with the sign-up sheet to open, or undefined to close it.
	onSignUpSheetChange: (sheet?: SignUpSheet) => void;
};

const MemberEventOverview = ({
	details,
	signUpSheet,
	onSignUpSheetChange,
}: MemberEventOverviewProps) => {
	const { loaded, programme, people, names, address } = details;
	const { event } = loaded;
	const goodToKnow = buildGoodToKnow(event);
	// Without a photo the event shows the placeholder picture of its kind.
	const placeholderName = event.kind === 'online' ? 'online' : 'creative';

	return (
		<Columns className="member-event-overview">
			<Column
				span={{
					default: 12,
					desktop: 8,
				}}
				className="member-event-overview-main"
			>
				{loaded.photoUrl ? (
					<Media
						src={loaded.photoUrl}
						alt=""
						ratio="16by10"
						isEager
					/>
				) : (
					<PhotoPlaceholder
						name={placeholderName}
						ratio="16by10"
					/>
				)}
				{(event.description ?? event.short_description) && (
					<p className="body is-large">{event.description ?? event.short_description}</p>
				)}
			</Column>

			<Column
				span={{
					default: 12,
					desktop: 4,
				}}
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
					people={people}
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

			<Column
				span={{
					default: 12,
					desktop: 8,
				}}
			>
				<ProgrammeCard
					eventId={event.id}
					items={programme}
					hostNames={names}
				/>
			</Column>
		</Columns>
	);
};

export default MemberEventOverview;
