'use client';

import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { useMarkReadOnOpen } from '@/hooks/useMarkReadOnOpen';
import { getModuleAccess, hasEditAccess } from '@/lib/dashboardModules';
import { formatDate, formatDaysWithMonth, getDutchDay } from '@/lib/formatDates';
import { formatList } from '@/lib/formatList';
import { buildConventionUrl } from '@/lib/urls/buildConsUrls';
import type { EventPart } from '@/lib/urls/buildEventUrls';
import { buildEditEventUrl, buildEventPageUrl, buildScannerUrl, DRAFT_EVENTS_URL, EVENTS_URL } from '@/lib/urls/buildEventUrls';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import type { MetaItem } from '@/materials/basics/Meta/Meta';
import type { TagProps } from '@/materials/basics/Tag/Tag';
import type { HeaderAction, HeaderTab } from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import type { DashboardPageHeader } from '@/materials/dashboard/DashboardPage/DashboardPage';
import AfterCon from '@/modules/events/components/AfterCon/AfterCon';
import ConOverview from '@/modules/events/components/ConOverview/ConOverview';
import ConPractical from '@/modules/events/components/ConPractical/ConPractical';
import EventCosts from '@/modules/events/components/EventCosts/EventCosts';
import EventPublishChecklist from '@/modules/events/components/EventPublishChecklist/EventPublishChecklist';
import EventTeamOverview from '@/modules/events/components/EventTeamOverview/EventTeamOverview';
import MemberEventOverview from '@/modules/events/components/MemberEventOverview/MemberEventOverview';
import ProgrammeCard from '@/modules/events/components/ProgrammeCard/ProgrammeCard';
import PublishEventDialog from '@/modules/events/components/PublishEventDialog/PublishEventDialog';
import RosterTab from '@/modules/events/components/RosterTab/RosterTab';
import { getSignUpState } from '@/modules/events/components/SignUpCard/SignUpCard';
import type { SignUpSheet } from '@/modules/events/components/SignUpCard/SignUpCard';
import SignupList from '@/modules/events/components/SignupList/SignupList';
import StaffTab from '@/modules/events/components/StaffTab/StaffTab';
import type { LoadedConEdition } from '@/modules/events/data/conEdition';
import type { EventDetails, EventRow, LoadedEvent } from '@/modules/events/data/events';
import { eventDetailsQuery, usePublishEvent } from '@/modules/events/data/events';
import { findRosterGaps, isRosterHidden } from '@/modules/events/lib/calculateRoster';
import { formatEventPlace } from '@/modules/events/lib/eventKinds';
import { formatEventDateLine } from '@/modules/events/lib/formatEventDateLine';
import { useMarkEventNotificationsRead } from '@/modules/notifications/data/notifications';
import ConSurvey from '@/modules/surveys/components/ConSurvey/ConSurvey';

// The parts &deel= can name; without one the page shows "Overzicht". A con has "Staff", "Rooster" and "Na afloop"
// instead of "Aanmeldingen", and "Informatie" when it is an edition of a convention. "Enquête" is no tab: it is the con's
// survey, opened from "Na afloop", with a header of its own.
const PARTS: EventPart[] = ['programma', 'aanmeldingen', 'staff', 'rooster', 'informatie', 'kosten', 'na-afloop', 'enquete'];

// The date under the title. A member reads the day of the week and until when ("Zo 29 nov · 13:00 – 18:00"); the event
// team the date and the start ("6 december · 14:30"); a con its days ("12 – 13 juni"), once it has any.
const formatDateLine = (loaded: LoadedEvent, edition: LoadedConEdition | null, isTeam: boolean): string => {
	const firstDay = edition?.days[0];
	const lastDay = edition?.days.at(-1);

	if (firstDay && lastDay) {
		return formatDaysWithMonth(firstDay.date, lastDay.date);
	}

	if (isTeam) {
		return `${formatDate(loaded.startsAt, 'day')} · ${formatDate(loaded.startsAt, 'time')}`;
	}

	return formatEventDateLine(loaded.startsAt, loaded.endsAt);
};

// Where it is. The exact address shows once the viewer may read it (a spot, or the event team); until then a meetup
// says its place, and to who is not on its list yet that the address follows after signing up.
const formatPlaceLine = (loaded: LoadedEvent, address: string | undefined): string => {
	const { event } = loaded;

	if (event.kind === 'online') {
		return formatEventPlace(event.kind, event.place);
	}

	if (address) {
		return address;
	}

	if (event.kind === 'meetup' && !loaded.isPast && !loaded.ownStatus && event.place) {
		return `${event.place} · het adres zie je na aanmelden`;
	}

	return event.place ?? '';
};

// The days the viewer stands in a block of a con's roster, as weekdays: "zaterdag". None when they are not on its staff
// or have no block yet.
const findOwnDays = (edition: LoadedConEdition): string[] => {
	const { ownStaffId } = edition;

	if (ownStaffId === undefined) {
		return [];
	}

	const ownDays = edition.days.filter((day) => day.blocks.some((block) => block.staffIds.includes(ownStaffId)));

	return ownDays.map((day) => formatDate(day.date, 'weekday'));
};

// The facts under the title: when and where; for someone on a con's staff the days they stand there ("Jij staat er
// zaterdag"); and for who has Cons the convention the con is an edition of, which leads to its page.
const buildFacts = ({ loaded, address, edition }: EventDetails, canEdit: boolean, canOpenCons: boolean): MetaItem[] => {
	const facts: MetaItem[] = [
		{
			text: formatDateLine(loaded, edition, canEdit),
			icon: 'calendar',
		},
		{
			text: formatPlaceLine(loaded, address),
			icon: 'map-pin',
		},
	];
	const ownDays = edition ? findOwnDays(edition) : [];
	const conventionId = edition?.settings.convention_id;

	if (ownDays.length > 0) {
		facts.push({
			text: `Jij staat er ${formatList(ownDays)}`,
			icon: 'users',
		});
	}

	if (canOpenCons && conventionId && edition.conventionName) {
		facts.push({
			text: edition.conventionName,
			icon: 'ticket',
			url: buildConventionUrl(conventionId),
		});
	}

	return facts;
};

// The tag beside the title. "Live" is for the event team, who also have drafts; for a member an event that is on
// needs no tag.
const buildStatusTag = ({ loaded, edition }: EventDetails, canEdit: boolean): TagProps | undefined => {
	if (loaded.event.status === 'concept') {
		return { value: 'Concept' };
	}

	if (loaded.isPast) {
		return { value: 'Afgelopen' };
	}

	if (edition) {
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

// The tabs: for the event team "Overzicht", "Programma", "Aanmeldingen" and "Kosten", or for a con "Staff", "Rooster"
// (with the number of gaps), "Kosten" and "Na afloop"; someone on a con's staff gets the con's "Programma" and
// "Rooster"; anyone else no tabs. A con that is an edition of a convention also has "Informatie" after "Rooster", for
// the event team and its staff. Everyone on the event team sees the "Kosten" tab, also without access to "Geld".
// Changing a cost stays with "Geld".
const buildTabs = ({ loaded, edition }: EventDetails, canEdit: boolean): HeaderTab[] => {
	const eventId = loaded.event.id;
	const overview = {
		label: 'Overzicht',
		url: buildEventPageUrl(eventId),
	};
	const costs = {
		label: 'Kosten',
		url: buildEventPageUrl(eventId, 'kosten'),
	};
	const programme = {
		label: 'Programma',
		url: buildEventPageUrl(eventId, 'programma'),
	};
	const roster = {
		label: 'Rooster',
		url: buildEventPageUrl(eventId, 'rooster'),
		count: edition && (canEdit || !isRosterHidden(edition.settings)) ? findRosterGaps(edition).length || undefined : undefined,
	};
	const practical: HeaderTab[] = edition?.settings.convention_id
		? [{
			label: 'Informatie',
			url: buildEventPageUrl(eventId, 'informatie'),
		}]
		: [];

	if (edition && canEdit) {
		return [
			overview,
			programme,
			{
				label: 'Staff',
				url: buildEventPageUrl(eventId, 'staff'),
				count: edition.staff.length,
			},
			roster,
			...practical,
			costs,
			{
				label: 'Na afloop',
				url: buildEventPageUrl(eventId, 'na-afloop'),
			},
		];
	}

	if (edition?.ownStaffId !== undefined) {
		return [overview, programme, roster, ...practical];
	}

	if (!canEdit) {
		return [];
	}

	return [
		overview,
		programme,
		{
			label: 'Aanmeldingen',
			url: buildEventPageUrl(eventId, 'aanmeldingen'),
			count: loaded.signedUp,
		},
		costs,
	];
};

// What the header needs besides the event.
type EventActionsContext = {
	// The part of the page on screen.
	part: EventPart;
	// Whether the viewer plans events.
	canEdit: boolean;
	// Whether the viewer may open Cons, for the link to a con's convention.
	canOpenCons: boolean;
	// Opens a sheet of the sign-up card.
	onSignUpSheetChange: (sheet: SignUpSheet) => void;
	// Opens the question before publishing.
	onPublishOpen: () => void;
};

// The button in the tab bar (below the desktop width) that opens a sheet of the sign-up card: "Plek nemen",
// "Afmelden", "Van de wachtlijst af" or "Aanmelden". Undefined when the viewer has nothing to do: a draft or a past
// event, or full without a waiting list, so nobody can sign up.
const buildSignUpAction = (loaded: LoadedEvent, onSignUpSheetChange: (sheet: SignUpSheet) => void): HeaderAction | undefined => {
	switch (getSignUpState(loaded)) {
		case 'offered':
			return {
				value: 'Plek nemen',
				icon: 'plus',
				isMobileOnly: true,
				onClick: () => onSignUpSheetChange('take'),
			};
		case 'signed_up':
			return {
				value: 'Afmelden',
				variant: 'outline',
				icon: 'close',
				isMobileOnly: true,
				onClick: () => onSignUpSheetChange('cancel'),
			};
		case 'waitlist':
			return {
				value: 'Van de wachtlijst af',
				variant: 'outline',
				icon: 'close',
				isMobileOnly: true,
				onClick: () => onSignUpSheetChange('cancel'),
			};
		case 'open':
			return {
				value: 'Aanmelden',
				icon: 'calendar-plus',
				isMobileOnly: true,
				onClick: () => onSignUpSheetChange(loaded.isFull ? 'full' : 'sign-up'),
			};
		default:
			return undefined;
	}
};

// "Kaart scannen" on the day of a published meetup, for its event team, as a con's staff has it under the con's
// roster. A meetup is on from the day it starts to the day it ends, in the Netherlands, as can_scan() in the database
// says. Undefined on any other day, and for any other event.
const buildScanAction = (event: EventRow): HeaderAction | undefined => {
	const today = getDutchDay(new Date());
	const isMeetupToday = event.kind === 'meetup'
		&& event.status === 'published'
		&& getDutchDay(event.starts_at) <= today
		&& today <= getDutchDay(event.ends_at ?? event.starts_at);

	if (!isMeetupToday) {
		return undefined;
	}

	return {
		value: 'Kaart scannen',
		icon: 'scan-line',
		url: buildScannerUrl(event.id),
	};
};

// The header's buttons. Below the desktop width the button to sign up or cancel is in the tab bar, only on the
// "Overzicht", where the sign-up card is; a computer has it in that card. The event team gets "Aanpassen", "Kaart
// scannen" on the day of a published meetup, and "Publiceren" for a draft. The last button is the wide one on a phone and
// the others go under ⋯, so signing up comes after the team's buttons: on a phone the team signs up as easily as any
// member.
const buildActions = ({ loaded, edition }: EventDetails, {
	part,
	canEdit,
	onSignUpSheetChange,
	onPublishOpen,
}: EventActionsContext): HeaderAction[] => {
	const { event } = loaded;
	const actions: HeaderAction[] = [];
	const hasSignUpCard = part === 'overzicht' && !(edition && canEdit);
	const signUpAction = hasSignUpCard ? buildSignUpAction(loaded, onSignUpSheetChange) : undefined;
	// A draft can be published once it says when and where it is; a meetup or con also needs its photo, which is
	// the first thing people see in the agenda. An online event without a photo shows Amelia.
	const isReadyToPublish = Boolean(event.place) && (event.kind === 'online' || Boolean(event.photo_path));

	// A con that is still a draft is finished and published in its steps, which know what it still misses.
	if (canEdit && event.kind === 'con' && event.status === 'concept') {
		return [{
			value: 'Verder in de stappen',
			icon: 'arrow-right',
			url: buildEditEventUrl(event),
		}];
	}

	if (canEdit) {
		actions.push({
			value: 'Aanpassen',
			variant: 'outline',
			icon: 'edit',
			url: buildEditEventUrl(event),
		});
	}

	const scanAction = canEdit ? buildScanAction(event) : undefined;

	if (scanAction) {
		actions.push(scanAction);
	}

	if (signUpAction) {
		actions.push(signUpAction);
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

// The header: "Evenement" until the event has loaded, or when it does not exist; then its name (under "Concepten" for a
// draft), its status, its facts, its buttons and its tabs.
const getEventHeader = (details: EventDetails | undefined, context: EventActionsContext): DashboardPageHeader => {
	if (!details) {
		return { title: 'Evenement' };
	}

	const { loaded } = details;

	return {
		currentPath: buildEventPageUrl(loaded.event.id, context.part),
		title: loaded.event.name,
		parent: loaded.event.status === 'concept'
			? {
				value: 'Concepten',
				url: DRAFT_EVENTS_URL,
			}
			: undefined,
		// The event team sees the photo small beside the title; a member sees it large on the page.
		media: context.canEdit && loaded.photoUrl ? { src: loaded.photoUrl } : undefined,
		tag: buildStatusTag(details, context.canEdit),
		facts: buildFacts(details, context.canEdit, context.canOpenCons),
		actions: buildActions(details, context),
		tabs: buildTabs(details, context.canEdit),
		// A member only reads "Evenementen", but signs up here: their own part of the page, so no "Alleen lezen".
		isOwn: !context.canEdit,
	};
};

type ProgrammeTabProps = {
	// The event, with its programme and the names of its hosts.
	details: EventDetails;
};

// "Programma" for the event team: the programme to change, and for a draft beside it what it still needs before it can
// be published.
const ProgrammeTab = ({ details }: ProgrammeTabProps) => {
	const { loaded, programme, names, edition } = details;
	const { event } = loaded;

	if (event.status !== 'concept') {
		return (
			<ProgrammeCard
				eventId={event.id}
				items={programme}
				days={edition?.days}
				hostNames={names}
				isEditable
			/>
		);
	}

	return (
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
					days={edition?.days}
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
				<EventPublishChecklist
					kind={event.kind}
					hasWhenAndWhere={Boolean(event.place)}
					hasPhoto={Boolean(event.photo_path)}
					photoName={event.photo_path?.split('/').at(-1)}
					spots={event.signup_limit === null ? 'Geen limiet' : String(event.signup_limit)}
				/>
			</Column>
		</Columns>
	);
};

/**
 * EventPage is one event in the dashboard, at /dashboard/evenementen/evenement/?id=…: one static page for every event,
 * because the site is a static export and events are made after it is built. A member reads the event and signs up
 * here; the event team gets its own "Overzicht" and tabs to run it, and a con has parts of its own, among them
 * "Informatie" of its convention.
 *
 * A member sees the photo, what it is, the programme, who comes and "Goed om te weten". The event team gets its own
 * "Overzicht" (how full, the day, where it is shared, or what a draft still needs), the tabs "Programma",
 * "Aanmeldingen" and "Kosten", the button "Aanpassen", "Publiceren" for a draft, and "Kaart scannen" on a meetup's day.
 * "Informatie" shows every part of the convention to whoever sees the tab.
 */
const EventPage = () => {
	const searchParams = useSearchParams();
	const eventId = Number(searchParams.get('id'));
	const part: EventPart = PARTS.find((name) => name === searchParams.get('deel')) ?? 'overzicht';
	const { modules, own, hasNotificationList } = useDashboard();
	const details = useQuery(eventDetailsQuery(eventId, own.id));
	const publish = usePublishEvent();
	const { mutate: markEventNotificationsRead } = useMarkEventNotificationsRead();
	const [isPublishOpen, setIsPublishOpen] = useState(false);
	const [signUpSheet, setSignUpSheet] = useState<SignUpSheet>();
	const canEdit = hasEditAccess(modules, 'events');
	const contentAccess = getModuleAccess(modules, 'content');
	const canOpenContent = contentAccess !== 'none';
	const canEditContent = contentAccess === 'edit';
	const canEditMoney = hasEditAccess(modules, 'money');
	const consAccess = getModuleAccess(modules, 'cons');
	// The event once it has loaded; undefined while it loads, when it failed, or when there is no such event.
	const eventDetails = details.data ?? undefined;

	// A member has no bell: opening the event reads the notifications about it, so the dot on "Evenementen" goes.
	// They may be unread whatever the menu shows: a push opens this page before the menu's dot has loaded.
	useMarkReadOnOpen(eventDetails ? eventId : undefined, !hasNotificationList, markEventNotificationsRead);

	// The con's survey is a page of its own inside the con, with its own header.
	if (part === 'enquete' && eventDetails?.edition && canOpenContent) {
		return (
			<ConSurvey
				eventId={eventId}
				eventName={eventDetails.loaded.event.name}
			/>
		);
	}

	return (
		<DashboardPage
			{...getEventHeader(eventDetails, {
				part,
				canEdit,
				canOpenCons: consAccess !== 'none',
				onSignUpSheetChange: setSignUpSheet,
				onPublishOpen: () => setIsPublishOpen(true),
			})}
			query={details}
			failedText="Het evenement is niet geladen."
			missing={{
				title: 'Dit evenement bestaat niet',
				text: 'Misschien is het verwijderd.',
				action: {
					value: 'Naar het overzicht',
					url: EVENTS_URL,
				},
			}}
		>
			{(loadedDetails) => {
				const { loaded, programme, people, names, address, edition } = loadedDetails;
				const { event } = loaded;
				const isStaff = edition?.ownStaffId !== undefined;
				const conventionId = edition?.settings.convention_id ?? undefined;
				const contactName = event.created_by ? names.get(event.created_by) : undefined;

				return (
					<>
						{part === 'overzicht' && edition && canEdit && (
							<ConOverview
								edition={edition}
								contactName={contactName}
							/>
						)}

						{part === 'overzicht' && !edition && canEdit && (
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
							<MemberEventOverview
								details={loadedDetails}
								signUpSheet={signUpSheet}
								onSignUpSheetChange={setSignUpSheet}
							/>
						)}

						{part === 'programma' && canEdit && <ProgrammeTab details={loadedDetails} />}

						{part === 'programma' && !canEdit && isStaff && (
							<ProgrammeCard
								eventId={event.id}
								items={programme}
								days={edition.days}
								hostNames={names}
							/>
						)}

						{part === 'aanmeldingen' && canEdit && (
							<SignupList
								eventName={event.name}
								limit={event.signup_limit}
								items={people}
							/>
						)}

						{part === 'staff' && edition && canEdit && (
							<StaffTab edition={edition} />
						)}

						{part === 'rooster' && edition && (canEdit || isStaff) && (
							<RosterTab
								// A new key starts the tab fresh when the requests change, so it opens on the first request
								// again.
								key={edition.withdrawals.map((request) => request.id).join()}
								edition={edition}
								canEdit={canEdit}
								contactName={contactName}
							/>
						)}

						{part === 'informatie' && conventionId !== undefined && (canEdit || isStaff) && (
							<ConPractical
								eventId={event.id}
								eventName={event.name}
								conventionId={conventionId}
								consAccess={consAccess}
							/>
						)}

						{part === 'kosten' && canEdit && (
							<EventCosts
								loadedEvent={loaded}
								canEditMoney={canEditMoney}
							/>
						)}

						{part === 'na-afloop' && edition && canEdit && (
							<AfterCon
								edition={edition}
								canOpenContent={canOpenContent}
								canEditContent={canEditContent}
							/>
						)}

						<PublishEventDialog
							name={event.name}
							open={isPublishOpen}
							isPending={publish.isPending}
							onClose={() => setIsPublishOpen(false)}
							onConfirm={() => publish.mutate(event.id, { onSuccess: () => setIsPublishOpen(false) })}
						/>
					</>
				);
			}}
		</DashboardPage>
	);
};

export default EventPage;
