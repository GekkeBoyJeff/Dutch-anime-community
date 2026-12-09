'use client';

// 'use client' makes this page also run in the browser: it reads ?id= and loads the event there, with the member's
// session.

import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { hasEditAccess } from '@/lib/dashboardModules';
import { findRosterGaps } from '@/lib/loadConvention';
import type { LoadedConvention } from '@/lib/loadConvention';
import { buildEventPageUrl } from '@/lib/loadEvents';
import type { LoadedEvent } from '@/lib/loadEvents';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Media from '@/materials/basics/Media/Media';
import type { TagProps } from '@/materials/basics/Tag/Tag';
import AvatarStack from '@/materials/components/AvatarStack/AvatarStack';
import Card from '@/materials/components/Card/Card';
import FactList from '@/materials/components/FactList/FactList';
import type { Fact } from '@/materials/components/FactList/FactList';
import PhotoPlaceholder from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';
import CountBar from '@/materials/dashboard/CountBar/CountBar';
import type { HeaderAction, HeaderTab } from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';

import PublishChecklist from '../_parts/PublishChecklist';
import PublishDialog from '../_parts/PublishDialog';

import { eventDetailsQuery } from './_data/loadEventDetails';
import type { EventDetails } from './_data/loadEventDetails';
import { usePublishEvent } from './_data/usePublishEvent';
import AfterCon from './_parts/AfterCon';
import ConOverview from './_parts/ConOverview';
import ConSurvey from './_parts/ConSurvey';
import EventCosts from './_parts/EventCosts';
import EventTeamOverview from './_parts/EventTeamOverview';
import ProgrammeCard from './_parts/ProgrammeCard';
import RosterTab from './_parts/RosterTab';
import type { SignUpSheet } from './_parts/SignUpCard';
import SignUpCard from './_parts/SignUpCard';
import SignupList from './_parts/SignupList';
import StaffTab from './_parts/StaffTab';

import '../events.scss';
import './event.scss';

// One event in the dashboard, at /dashboard/evenementen/evenement/?id=…: one static page for every event, because the
// site is a static export and events are made after it is built. A member reads the event and signs up here; the event
// team gets its own "Overzicht" and tabs to run it, and a con has parts of its own.

// The parts of the page, as tabs: ?deel= in the address. A con has "Staff", "Rooster" and "Na afloop" instead of
// "Aanmeldingen". "Enquête" is no tab: it is the con's survey, opened from "Na afloop", with a header of its own.
type EventTab = 'overzicht' | 'programma' | 'aanmeldingen' | 'staff' | 'rooster' | 'kosten' | 'na-afloop' | 'enquete';

const PARTS: EventTab[] = ['programma', 'aanmeldingen', 'staff', 'rooster', 'kosten', 'na-afloop', 'enquete'];

// How many faces show beside "en 9 anderen".
const FACE_COUNT = 5;

// "6 december", for the event team's date line and a con's days.
const DATE_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	day: 'numeric',
	month: 'long',
});
// "zo 29 nov", for a member's date line.
const SHORT_DATE_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	weekday: 'short',
	day: 'numeric',
	month: 'short',
});
const TIME_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	hour: '2-digit',
	minute: '2-digit',
});

// The days of a con under its title: "21 november", "21 en 22 november", "12 t/m 14 maart".
const formatConDates = (convention: LoadedConvention): string | undefined => {
	const first = convention.days[0];
	const last = convention.days.at(-1);

	if (!first || !last) {
		return undefined;
	}

	if (first === last) {
		return DATE_FORMAT.format(first.date);
	}

	const isSameMonth = first.date.getMonth() === last.date.getMonth();
	const start = isSameMonth ? String(first.date.getDate()) : DATE_FORMAT.format(first.date);
	const joiner = convention.days.length === 2 ? 'en' : 't/m';

	return `${start} ${joiner} ${DATE_FORMAT.format(last.date)}`;
};

// The date under the title. A member reads the day of the week and until when ("Zo 29 nov · 13:00 – 18:00"); the event
// team the date and the start ("6 december · 14:30"); a con its days.
const formatDateLine = (loaded: LoadedEvent, convention: LoadedConvention | null, isTeam: boolean): string => {
	const conDates = convention && formatConDates(convention);

	if (conDates) {
		return conDates;
	}

	const start = TIME_FORMAT.format(loaded.startsAt);

	if (isTeam) {
		return `${DATE_FORMAT.format(loaded.startsAt)} · ${start}`;
	}

	const day = SHORT_DATE_FORMAT.format(loaded.startsAt);
	const times = loaded.endsAt ? `${start} – ${TIME_FORMAT.format(loaded.endsAt)}` : start;

	return `${day.charAt(0).toUpperCase()}${day.slice(1)} · ${times}`;
};

// Where it is. The exact address shows once the viewer may read it (a spot, or the event team); until then a meetup
// says its place, and to who is not on its list yet that the address follows after signing up.
const formatPlaceLine = (loaded: LoadedEvent, address: string | undefined): string => {
	const { event } = loaded;

	if (event.kind === 'online') {
		return `Online · ${event.place ?? ''}`;
	}

	if (address) {
		return address;
	}

	if (event.kind === 'meetup' && !loaded.isPast && !loaded.ownStatus && event.place) {
		return `${event.place} · het adres zie je na aanmelden`;
	}

	return event.place ?? '';
};

// The tag beside the title. "Live" is for the event team, who also have drafts; for a member an event that is on
// needs no tag.
const buildStatusTag = ({ loaded, convention }: EventDetails, canEdit: boolean): TagProps | undefined => {
	if (loaded.event.status === 'concept') {
		return { value: 'Concept' };
	}

	if (loaded.isPast) {
		return { value: 'Afgelopen' };
	}

	if (convention) {
		return {
			value: 'Con',
			tone: 'purple',
		};
	}

	if (canEdit) {
		return {
			value: 'Live',
			tone: 'good',
		};
	}

	return undefined;
};

// The tabs: for the event team "Overzicht", "Programma", "Aanmeldingen" and "Kosten", or for a con "Staff",
// "Rooster" (with the number of gaps), "Kosten" and "Na afloop"; someone on a con's staff gets the con's "Rooster";
// anyone else no tabs. Everyone on the event team sees the "Kosten" tab, also without access to "Geld". Changing a
// cost stays with "Geld".
const buildTabs = ({ loaded, convention }: EventDetails, canEdit: boolean): HeaderTab[] => {
	const pageUrl = buildEventPageUrl(loaded.event.id);
	const overview = {
		label: 'Overzicht',
		url: pageUrl,
	};
	const costs = {
		label: 'Kosten',
		url: `${pageUrl}&deel=kosten`,
	};
	const roster = {
		label: 'Rooster',
		url: `${pageUrl}&deel=rooster`,
		count: convention ? findRosterGaps(convention).length || undefined : undefined,
	};

	if (convention && canEdit) {
		return [
			overview,
			{
				label: 'Programma',
				url: `${pageUrl}&deel=programma`,
			},
			{
				label: 'Staff',
				url: `${pageUrl}&deel=staff`,
				count: convention.staff.length,
			},
			roster,
			costs,
			{
				label: 'Na afloop',
				url: `${pageUrl}&deel=na-afloop`,
			},
		];
	}

	if (convention?.ownStaffId !== undefined) {
		return [overview, roster];
	}

	if (!canEdit) {
		return [];
	}

	return [
		overview,
		{
			label: 'Programma',
			url: `${pageUrl}&deel=programma`,
		},
		{
			label: 'Aanmeldingen',
			url: `${pageUrl}&deel=aanmeldingen`,
			count: loaded.signedUp,
		},
		costs,
	];
};

// What the header's buttons need besides the event.
type EventActionsContext = {
	part: EventTab;
	canEdit: boolean;
	// Opens a sheet of the sign-up card.
	onSignUpSheetChange: (sheet: SignUpSheet) => void;
	// Opens the question before publishing.
	onPublishOpen: () => void;
};

// The header's buttons. On a phone the button to sign up or cancel is in the round button at the bottom, only on the
// "Overzicht", where the sign-up card is; a computer has it in that card. The event team gets "Aanpassen", and
// "Publiceren" for a draft.
const buildActions = ({ loaded, convention }: EventDetails, {
	part,
	canEdit,
	onSignUpSheetChange,
	onPublishOpen,
}: EventActionsContext): HeaderAction[] => {
	const { event } = loaded;
	const actions: HeaderAction[] = [];
	const hasSignUpCard = part === 'overzicht' && !(convention && canEdit) && event.status === 'published' && !loaded.isPast;
	// Full without a waiting list: nobody can sign up, so there is no button.
	const isClosed = loaded.isFull && !event.has_waitlist;
	// A draft can be published once it says when and where it is; a meetup or con also needs its photo, which is
	// the first thing people see in the agenda. An online event without a photo shows Amelia.
	const isReadyToPublish = Boolean(event.place) && (event.kind === 'online' || Boolean(event.photo_path));

	if (hasSignUpCard && loaded.ownStatus === 'offered') {
		actions.push({
			value: 'Plek nemen',
			icon: 'plus',
			isPhoneOnly: true,
			onClick: () => onSignUpSheetChange('take'),
		});
	} else if (hasSignUpCard && loaded.ownStatus === 'signed_up') {
		actions.push({
			value: 'Afmelden',
			variant: 'outline',
			icon: 'close',
			isPhoneOnly: true,
			onClick: () => onSignUpSheetChange('cancel'),
		});
	} else if (hasSignUpCard && loaded.ownStatus === 'waitlist') {
		actions.push({
			value: 'Van de wachtlijst af',
			variant: 'outline',
			icon: 'close',
			isPhoneOnly: true,
			onClick: () => onSignUpSheetChange('cancel'),
		});
	} else if (hasSignUpCard && !loaded.ownStatus && !isClosed) {
		actions.push({
			value: 'Aanmelden',
			icon: 'calendar-plus',
			isPhoneOnly: true,
			onClick: () => onSignUpSheetChange(loaded.isFull ? 'full' : 'sign-up'),
		});
	}

	if (canEdit) {
		actions.push({
			value: 'Aanpassen',
			variant: 'outline',
			icon: 'edit',
			url: `/dashboard/evenementen/plannen/?id=${event.id}`,
		});
	}

	if (canEdit && event.status === 'concept') {
		actions.push({
			value: 'Publiceren',
			icon: 'globe',
			disabled: !isReadyToPublish,
			onClick: onPublishOpen,
		});
	}

	return actions;
};

// A member sees the photo, what it is, the programme, who comes and "Goed om te weten". The event team gets its own
// "Overzicht" (how full, the day, where it is shared, or what a draft still needs), the tabs "Programma",
// "Aanmeldingen" and "Kosten", the button "Aanpassen", and "Publiceren" for a draft.
const EventPage = () => {
	const searchParams = useSearchParams();
	const eventId = Number(searchParams.get('id'));
	const part: EventTab = PARTS.find((name) => name === searchParams.get('deel')) ?? 'overzicht';
	const { modules, own } = useDashboard();
	const details = useQuery(eventDetailsQuery(eventId, own.id));
	const publish = usePublishEvent();
	const [isPublishOpen, setIsPublishOpen] = useState(false);
	const [signUpSheet, setSignUpSheet] = useState<SignUpSheet>();
	const canEdit = hasEditAccess(modules, '/dashboard/evenementen/');
	const contentAccess = modules.find((module) => module.url === '/dashboard/inhoud/')?.access ?? 'none';
	const canOpenContent = contentAccess !== 'none';
	const canEditContent = contentAccess === 'edit';
	const canEditMoney = hasEditAccess(modules, '/dashboard/geld/');
	const pageUrl = buildEventPageUrl(eventId);
	// The event once it has loaded; undefined while it loads, when it failed, or when there is no such event.
	const eventDetails = details.data ?? undefined;
	const loadedEvent = eventDetails?.loaded;

	// The con's survey is a page of its own inside the con, with its own header.
	if (part === 'enquete' && eventDetails?.convention && canOpenContent) {
		return (
			<ConSurvey
				eventId={eventId}
				eventName={eventDetails.loaded.event.name}
				conUrl={pageUrl}
			/>
		);
	}

	return (
		<DashboardPage
			currentPath={part === 'overzicht' ? pageUrl : `${pageUrl}&deel=${part}`}
			title={loadedEvent ? loadedEvent.event.name : 'Evenement'}
			parent={loadedEvent?.event.status === 'concept'
				? {
					value: 'Concepten',
					url: '/dashboard/evenementen/concepten/',
				}
				: undefined}
			// The event team sees the photo small beside the title; a member sees it large on the page.
			media={canEdit && loadedEvent?.photoUrl ? { src: loadedEvent.photoUrl } : undefined}
			tag={eventDetails && buildStatusTag(eventDetails, canEdit)}
			facts={eventDetails && [
				{
					text: formatDateLine(eventDetails.loaded, eventDetails.convention, canEdit),
					icon: 'calendar',
				},
				{
					text: formatPlaceLine(eventDetails.loaded, eventDetails.address),
					icon: 'map-pin',
				},
			]}
			actions={eventDetails && buildActions(eventDetails, {
				part,
				canEdit,
				onSignUpSheetChange: setSignUpSheet,
				onPublishOpen: () => setIsPublishOpen(true),
			})}
			tabs={eventDetails && buildTabs(eventDetails, canEdit)}
			// A member only reads "Evenementen", but signs up here: their own part of the page, so no "Alleen lezen".
			isOwn={eventDetails !== undefined && !canEdit}
			query={details}
			failedText="Het evenement is niet geladen."
			missing={{
				title: 'Dit evenement bestaat niet',
				text: 'Misschien is het verwijderd.',
				action: {
					value: 'Naar het overzicht',
					url: '/dashboard/evenementen/',
				},
			}}
		>
			{({ loaded, programme, people, names, address, convention }) => {
				const { event } = loaded;
				const isStaff = convention?.ownStaffId !== undefined;
				const contactName = event.created_by ? names.get(event.created_by) : undefined;
				const signedUp = people.filter((person) => person.status === 'signed_up');
				const faces = signedUp.slice(0, FACE_COUNT).map((person) => ({
					src: person.avatarUrl,
				}));
				const others = signedUp.length - faces.length;
				// Without a photo the event shows the placeholder picture of its kind.
				const placeholderName = event.kind === 'online' ? 'online' : 'creative';
				const goodToKnow: Fact[] = [];

				if (event.contribution) {
					goodToKnow.push({
						label: 'Bijdrage',
						value: event.contribution,
					});
				}

				if (event.bring_along) {
					goodToKnow.push({
						label: 'Meenemen',
						value: event.bring_along,
					});
				}

				if (event.age_note) {
					goodToKnow.push({
						label: 'Leeftijd',
						value: event.age_note,
					});
				}

				return (
					<>
						{part === 'overzicht' && convention && canEdit && (
							<ConOverview
								convention={convention}
								contactName={contactName}
								staffUrl={`${pageUrl}&deel=staff`}
							/>
						)}

						{part === 'overzicht' && !convention && canEdit && (
							<EventTeamOverview
								loadedEvent={loaded}
								programme={programme}
								hostNames={names}
								address={address}
								contactName={contactName}
								signUpSheet={signUpSheet}
								onSignUpSheetChange={setSignUpSheet}
							/>
						)}

						{part === 'overzicht' && !canEdit && (
							<Columns>
								<Column
									span={{
										default: 12,
										desktop: 8,
									}}
									className="event-main"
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
									className="event-side"
								>
									<SignUpCard
										loadedEvent={loaded}
										address={address}
										programme={programme}
										sheet={signUpSheet}
										onSheetChange={setSignUpSheet}
									/>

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
						)}

						{part === 'programma' && canEdit && event.status === 'published' && (
							<ProgrammeCard
								eventId={event.id}
								items={programme}
								hostNames={names}
								isEditable
							/>
						)}

						{part === 'programma' && canEdit && event.status === 'concept' && (
							<Columns>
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
										isEditable
									/>
								</Column>
								<Column
									span={{
										default: 12,
										desktop: 4,
									}}
								>
									<PublishChecklist
										kind={event.kind}
										hasWhenAndWhere={Boolean(event.place)}
										hasPhoto={Boolean(event.photo_path)}
										photoName={event.photo_path?.split('/').at(-1)}
										spots={event.signup_limit === null ? 'Geen limiet' : String(event.signup_limit)}
									/>
								</Column>
							</Columns>
						)}

						{part === 'aanmeldingen' && canEdit && (
							<SignupList
								eventName={event.name}
								limit={event.signup_limit}
								items={people}
							/>
						)}

						{part === 'staff' && convention && canEdit && (
							<StaffTab convention={convention} />
						)}

						{part === 'rooster' && convention && (canEdit || isStaff) && (
							<RosterTab
								// A new key starts the tab fresh when the requests change, so it opens on the first request
								// again.
								key={convention.withdrawals.map((request) => request.id).join()}
								convention={convention}
								canEdit={canEdit}
								contactName={contactName}
							/>
						)}

						{part === 'kosten' && canEdit && (
							<EventCosts
								loadedEvent={loaded}
								canEditMoney={canEditMoney}
							/>
						)}

						{part === 'na-afloop' && convention && canEdit && (
							<AfterCon
								convention={convention}
								conUrl={pageUrl}
								canOpenContent={canOpenContent}
								canEditContent={canEditContent}
							/>
						)}

						<PublishDialog
							name={event.name}
							open={isPublishOpen}
							isPending={publish.isPending}
							onOpenChange={setIsPublishOpen}
							onConfirm={() => publish.mutate(event.id, { onSuccess: () => setIsPublishOpen(false) })}
						/>
					</>
				);
			}}
		</DashboardPage>
	);
};

// useSearchParams needs a Suspense boundary in a static export: the page is built without an address, and reads ?id=
// in the browser.
const EventPageWithSearchParams = () => (
	<div className="event">
		<Suspense>
			<EventPage />
		</Suspense>
	</div>
);

export default EventPageWithSearchParams;
