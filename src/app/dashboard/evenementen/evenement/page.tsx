'use client';

// 'use client' makes this page also run in the browser: it reads ?id= and loads the event there, with the member's
// session.

import { usePathname, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { hasEditAccess } from '@/lib/dashboardModules';
import { findRosterGaps, loadConvention } from '@/lib/loadConvention';
import type { LoadedConvention } from '@/lib/loadConvention';
import { buildEventPageUrl, loadEvents } from '@/lib/loadEvents';
import type { LoadedEvent } from '@/lib/loadEvents';
import { getSupabase } from '@/lib/supabase';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Media from '@/materials/basics/Media/Media';
import Progress from '@/materials/basics/Progress/Progress';
import AvatarStack from '@/materials/components/AvatarStack/AvatarStack';
import FactList from '@/materials/components/FactList/FactList';
import type { Fact } from '@/materials/components/FactList/FactList';
import { notify } from '@/materials/components/Notification/Notification';
import PhotoPlaceholder from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';
import DashboardHeader from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import type { HeaderAction } from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import EmptyState from '@/materials/dashboard/EmptyState/EmptyState';
import InlineError from '@/materials/dashboard/InlineError/InlineError';
import type { Database } from '@/types/database.types';

import PublishChecklist from '../PublishChecklist';
import PublishDialog from '../PublishDialog';

import AfterCon from './AfterCon';
import ConOverview from './ConOverview';
import ConSurvey from './ConSurvey';
import EventCosts from './EventCosts';
import EventTeamOverview from './EventTeamOverview';
import ProgrammeCard from './ProgrammeCard';
import RosterTab from './RosterTab';
import type { SignUpSheet } from './SignUpCard';
import SignUpCard from './SignUpCard';
import type { SignupPerson } from './SignupList';
import SignupList from './SignupList';
import StaffTab from './StaffTab';

import '../../eventPlaces.scss';
import '../evenementen.scss';
import './evenement.scss';

// One event in the dashboard, at /dashboard/evenementen/evenement/?id=…: one static page for every event, because the
// site is a static export and events are made after it is built. A member reads the event and signs up here; the event
// team gets its own "Overzicht" and tabs to run it, and a con has parts of its own.

type ProgrammeItem = Database['public']['Tables']['programme_items']['Row'];

// Everything the page shows about one event.
type EventDetails = {
	loaded: LoadedEvent;
	programme: ProgrammeItem[];
	people: SignupPerson[];
	// The names of the people on the event (hosts, the maker, who signed up), by member id.
	names: Map<number, string>;
	// The exact address, only for those with a spot and the event team.
	address?: string;
	// For a con: its days, staff, roster and packing list.
	convention?: LoadedConvention;
};

// What the page has: loading, an event, no such event (or one the viewer may not see), or a failure.
type PageState =
	| { status: 'loading' }
	| { status: 'missing' }
	| { status: 'failed' }
	| { status: 'ready'; details: EventDetails };

// The parts of the page, as tabs: ?deel= in the address. A con has "Staff", "Rooster" and "Na afloop" instead of
// "Aanmeldingen". "Enquête" is no tab: it is the con's survey, opened from "Na afloop", with a header of its own.
type EventTab = 'overzicht' | 'programma' | 'aanmeldingen' | 'staff' | 'rooster' | 'kosten' | 'na-afloop' | 'enquete';

const PARTS: EventTab[] = ['programma', 'aanmeldingen', 'staff', 'rooster', 'kosten', 'na-afloop', 'enquete'];

// How many faces show beside "en 9 anderen".
const FACE_COUNT = 5;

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

// Loads the event, its programme, the people on it (through event_people, because a member may not read the members
// table) and the address. The address comes back only for those with a spot and the event team (RLS); for anyone
// else the answer is empty.
const loadEventDetails = async (eventId: number): Promise<EventDetails | undefined> => {
	const supabase = getSupabase();
	const [events, programmeResult, peopleResult, signupsResult, addressResult, convention] = await Promise.all([
		loadEvents(eventId),
		supabase.from('programme_items').select('*').eq('event_id', eventId).order('starts_at').order('id'),
		supabase.rpc('event_people', { target_event: eventId }),
		supabase.from('signups').select('member_id, status, created_at').eq('event_id', eventId).order('created_at').order('id'),
		supabase.from('event_addresses').select('address').eq('event_id', eventId).maybeSingle(),
		loadConvention(eventId),
	]);
	const loaded = events[0];

	if (!loaded) {
		return undefined;
	}

	for (const result of [programmeResult, peopleResult, signupsResult, addressResult]) {
		if (result.error) {
			throw result.error;
		}
	}

	const peopleById = new Map((peopleResult.data ?? []).map((person) => [person.member_id, person]));
	const people: SignupPerson[] = (signupsResult.data ?? []).map((signup) => {
		const person = peopleById.get(signup.member_id);

		return {
			memberId: signup.member_id,
			name: person?.name ?? 'Verwijderd lid',
			avatarUrl: person?.avatar_url ?? undefined,
			rank: person?.rank,
			status: signup.status,
			since: signup.created_at,
		};
	});

	return {
		loaded,
		programme: programmeResult.data ?? [],
		people,
		names: new Map((peopleResult.data ?? []).map((person) => [person.member_id, person.name])),
		address: addressResult.data?.address,
		convention,
	};
};

const MONTH_DAY_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	day: 'numeric',
	month: 'long',
});

// The days of a con under its title: "21 november", "21 en 22 november", "12 t/m 14 maart".
const formatConDates = (convention: LoadedConvention): string | undefined => {
	const first = convention.days[0];
	const last = convention.days.at(-1);

	if (!first || !last) {
		return undefined;
	}

	if (first === last) {
		return MONTH_DAY_FORMAT.format(first.date);
	}

	const isSameMonth = first.date.getMonth() === last.date.getMonth();
	const start = isSameMonth ? String(first.date.getDate()) : MONTH_DAY_FORMAT.format(first.date);
	const joiner = convention.days.length === 2 ? 'en' : 't/m';

	return `${start} ${joiner} ${MONTH_DAY_FORMAT.format(last.date)}`;
};

// The date under the title. A member reads the day of the week and until when ("Zo 29 nov · 13:00 – 18:00"); the event
// team the date and the start ("6 december · 14:30"); a con its days.
const formatDateLine = (loaded: LoadedEvent, convention: LoadedConvention | undefined, isTeam: boolean): string => {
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

// A member sees the photo, what it is, the programme, who comes and "Goed om te weten". The event team gets its own
// "Overzicht" (how full, the day, where it is shared, or what a concept still needs), the tabs "Programma",
// "Aanmeldingen" and "Kosten", the button "Aanpassen", and "Publiceren" for a concept.
const EventPage = () => {
	const pathname = usePathname();
	const searchParams = useSearchParams();
	const eventId = Number(searchParams.get('id'));
	const part: EventTab = PARTS.find((name) => name === searchParams.get('deel')) ?? 'overzicht';
	const { modules, ownModule } = useDashboard();
	const [state, setState] = useState<PageState>({ status: 'loading' });
	const [isPublishOpen, setIsPublishOpen] = useState(false);
	const [signUpSheet, setSignUpSheet] = useState<SignUpSheet>();
	const canEdit = hasEditAccess(modules, '/dashboard/evenementen/');
	const contentAccess = modules.find((module) => module.url === '/dashboard/inhoud/')?.access ?? 'none';
	const canOpenContent = contentAccess !== 'none';
	const canEditContent = contentAccess === 'edit';
	const canEditMoney = hasEditAccess(modules, '/dashboard/geld/');

	const showEvent = useCallback(() => {
		loadEventDetails(eventId)
			.then((details) => setState(details ? {
				status: 'ready',
				details,
			} : { status: 'missing' }))
			.catch(() => setState({ status: 'failed' }));
	}, [eventId]);

	useEffect(() => {
		showEvent();
	}, [showEvent]);

	const handleRetry = () => {
		setState({ status: 'loading' });
		showEvent();
	};

	if (state.status !== 'ready') {
		return (
			<>
				<DashboardHeader
					modules={modules}
					ownModule={ownModule}
					currentPath={`${pathname}?id=${eventId}`}
					title="Evenement"
				/>
				{state.status === 'failed' && (
					<InlineError
						text="Het evenement is niet geladen."
						onRetry={handleRetry}
					/>
				)}
				{state.status === 'missing' && (
					<EmptyState
						amelia="peeking"
						title="Dit evenement bestaat niet"
						text="Misschien is het verwijderd."
						action={{
							value: 'Naar het overzicht',
							url: '/dashboard/evenementen/',
						}}
					/>
				)}
			</>
		);
	}

	const { loaded, programme, people, names, address, convention } = state.details;
	const { event } = loaded;
	const isStaff = convention?.ownStaffId !== undefined;
	const contactName = event.created_by ? names.get(event.created_by) : undefined;
	const pageUrl = buildEventPageUrl(event.id);
	const signedUp = people.filter((person) => person.status === 'signed_up');
	const faces = signedUp.slice(0, FACE_COUNT).map((person) => ({
		src: person.avatarUrl,
	}));
	const others = signedUp.length - faces.length;
	// A concept can be published once it says when and where it is; a meetup or con also needs its photo, which is
	// the first thing people see in the agenda. An online event without a photo shows Amelia.
	const isReadyToPublish = Boolean(event.place) && (event.kind === 'online' || Boolean(event.photo_path));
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

	// The tag beside the title. "Live" is for the event team, who also have concepts; for a member an event that is on
	// needs no tag.
	let statusTag: { value: string; tone?: 'good' | 'purple' } | undefined;

	if (canEdit) {
		statusTag = {
			value: 'Live',
			tone: 'good',
		};
	}

	if (event.status === 'concept') {
		statusTag = { value: 'Concept' };
	} else if (loaded.isPast) {
		statusTag = { value: 'Afgelopen' };
	} else if (convention) {
		statusTag = {
			value: 'Con',
			tone: 'purple',
		};
	}

	const handlePublish = async () => {
		const { error } = await getSupabase().from('events').update({ status: 'published' }).eq('id', event.id);

		setIsPublishOpen(false);

		if (error) {
			notify({
				title: 'Publiceren lukte niet. Probeer het opnieuw.',
				type: 'error',
			});
			return;
		}

		notify({ title: 'Gepubliceerd. Het staat op de site en in de agenda.' });
		showEvent();
	};

	// The tabs: for the event team "Overzicht", "Programma", "Aanmeldingen" and "Kosten", or for a con "Staff",
	// "Rooster" (with the number of gaps), "Kosten" and "Na afloop"; someone on a con's staff gets the con's "Rooster";
	// anyone else no tabs. Everyone on the event team sees the "Kosten" tab, also without access to "Geld". Changing a
	// cost stays with "Geld".
	const buildTabs = () => {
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

		if (convention && isStaff) {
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

	// On a phone the button to sign up or cancel is in the bar at the bottom; a computer has it in the sign-up card.
	// Only on the "Overzicht", where that card is.
	const actions: HeaderAction[] = [];
	const hasSignUpCard = part === 'overzicht' && !(convention && canEdit) && event.status === 'published' && !loaded.isPast;
	// Full without a waiting list: nobody can sign up, so there is no button.
	const isClosed = loaded.isFull && !event.has_waitlist;

	if (hasSignUpCard && loaded.ownStatus === 'offered') {
		actions.push({
			value: 'Plek nemen',
			isPhoneOnly: true,
			onClick: () => setSignUpSheet('take'),
		});
	} else if (hasSignUpCard && loaded.ownStatus === 'signed_up') {
		actions.push({
			value: 'Afmelden',
			variant: 'outline',
			isPhoneOnly: true,
			onClick: () => setSignUpSheet('cancel'),
		});
	} else if (hasSignUpCard && loaded.ownStatus === 'waitlist') {
		actions.push({
			value: 'Van de wachtlijst af',
			variant: 'outline',
			isPhoneOnly: true,
			onClick: () => setSignUpSheet('cancel'),
		});
	} else if (hasSignUpCard && !loaded.ownStatus && !isClosed) {
		actions.push({
			value: 'Aanmelden',
			isPhoneOnly: true,
			onClick: () => setSignUpSheet(loaded.isFull ? 'full' : 'sign-up'),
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
			disabled: !isReadyToPublish,
			onClick: () => setIsPublishOpen(true),
		});
	}

	// The con's survey is a page of its own inside the con, with its own header.
	if (part === 'enquete' && convention && canOpenContent) {
		return (
			<ConSurvey
				convention={convention}
				conUrl={pageUrl}
			/>
		);
	}

	return (
		<>
			<DashboardHeader
				modules={modules}
				ownModule={ownModule}
				currentPath={part === 'overzicht' ? pageUrl : `${pageUrl}&deel=${part}`}
				title={event.name}
				// A concept's page sits under "Concepten" in the breadcrumb.
				parent={event.status === 'concept'
					? {
						value: 'Concepten',
						url: '/dashboard/evenementen/concepten/',
					}
					: undefined}
				// The event team sees the photo small beside the title; a member sees it large on the page.
				pictureUrl={canEdit ? loaded.photoUrl : undefined}
				tag={statusTag}
				facts={[
					{
						text: formatDateLine(loaded, convention, canEdit),
						icon: 'calendar',
					},
					{
						text: formatPlaceLine(loaded, address),
						icon: 'map-pin',
					},
				]}
				actions={actions}
				tabs={buildTabs()}
				// A member only reads "Evenementen", but signs up here: their own part of the page, so no "Alleen lezen".
				isOwn={!canEdit}
			/>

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
					onChange={showEvent}
				/>
			)}

			{part === 'overzicht' && !canEdit && (
				<Columns>
					<Column
						span={{
							default: 12,
							desktop: 8,
						}}
						className="event-page-main"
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

					{/* On a desktop this column runs beside both the photo and the programme; on a phone it comes between
					    them, so signing up sits right under the description. */}
					<Column
						span={{
							default: 12,
							desktop: 4,
						}}
						className="event-page-side"
					>
						<SignUpCard
							loadedEvent={loaded}
							address={address}
							programme={programme}
							sheet={signUpSheet}
							onSheetChange={setSignUpSheet}
							onChange={showEvent}
						/>

						<section className="event-page-card">
							<h2 className="title is-h4">{event.signup_limit === null ? 'Wie komt' : 'Plekken'}</h2>
							{event.signup_limit === null && <p className="body is-small">Geen limiet: iedereen kan erbij.</p>}
							{event.signup_limit !== null && (
								<div className="event-places">
									<p className="event-places-count">
										<span className="body is-small">Bezet</span>
										<span>
											<strong>{loaded.signedUp}</strong>
											{` / ${event.signup_limit}`}
										</span>
									</p>
									<Progress
										value={Math.min(loaded.signedUp, event.signup_limit)}
										max={event.signup_limit}
										ariaLabel={`${loaded.signedUp} van ${event.signup_limit} plekken bezet`}
									/>
								</div>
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
						</section>

						{goodToKnow.length > 0 && (
							<section className="event-page-card">
								<h2 className="title is-h4">Goed om te weten</h2>
								<FactList items={goodToKnow} />
							</section>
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
					onChange={showEvent}
				/>
			)}

			{/* A concept keeps what it still needs beside its programme. */}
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
							onChange={showEvent}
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
				<StaffTab
					convention={convention}
					onChange={showEvent}
				/>
			)}

			{part === 'rooster' && convention && (canEdit || isStaff) && (
				<RosterTab
					// A new key starts the tab fresh when the requests change, so it opens on the first request again.
					key={convention.withdrawals.map((request) => request.id).join()}
					convention={convention}
					canEdit={canEdit}
					contactName={contactName}
					onChange={showEvent}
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
				onOpenChange={setIsPublishOpen}
				onConfirm={handlePublish}
			/>
		</>
	);
};

// useSearchParams needs a Suspense boundary in a static export: the page is built without an address, and reads ?id=
// in the browser.
const EventPageWithSearchParams = () => (
	<Suspense>
		<EventPage />
	</Suspense>
);

export default EventPageWithSearchParams;
