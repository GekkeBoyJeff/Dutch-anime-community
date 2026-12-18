'use client';

// StartPage is "Start", at /dashboard/: "what do I need to do now?". Everyone gets their own version, built from blocks
// that follow their access: a member's, an event planner's, the yakuza's and the Oyabun's (LeadersStart), and on a con
// day the shift of someone on the con's staff (ConDay). The page loads in one round and enters at once
// (useStartFrame).

import { useQuery } from '@tanstack/react-query';

import type { LoadedConEdition } from '@/data/events/conEdition';
import type { LoadedEvent } from '@/data/events/events';
import { toEventCard } from '@/data/events/events';
import { ownCardQuery } from '@/data/me/ownCard';
import type { OwnSupport } from '@/data/me/ownCard';
import { useStartFrame } from '@/data/start/start';
import type { StartFrame } from '@/data/start/start';
import { PHONE_QUERY } from '@/design-system/breakpoints.mjs';
import { useDashboard } from '@/hooks/useDashboard';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import type { DashboardModule } from '@/lib/dashboardModules';
import { filterModulesByKeys, getModuleAccess, hasEditAccess, isClosedToViewer } from '@/lib/dashboardModules';
import { EVENTS_URL } from '@/lib/events/buildEventUrls';
import { findNextOwnShift } from '@/lib/events/calculateRoster';
import { isOwnDayDone } from '@/lib/events/isOwnDayDone';
import { formatDate } from '@/lib/formatDates';
import { formatList } from '@/lib/formatList';
import { getFirstName } from '@/lib/members/getFirstName';
import { FORMS_URL } from '@/lib/messages/buildMessageUrls';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import ListItem from '@/materials/basics/ListItem/ListItem';
import type { MetaItem } from '@/materials/basics/Meta/Meta';
import Stack from '@/materials/basics/Stack/Stack';
import Card from '@/materials/components/Card/Card';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import type { DashboardPageHeader } from '@/materials/dashboard/DashboardPage/DashboardPage';
import BadgeStamps from '@/materials/dashboard/me/BadgeStamps/BadgeStamps';
import OwnStatus from '@/materials/dashboard/me/OwnStatus/OwnStatus';
import SupporterTier from '@/materials/dashboard/me/SupporterTier/SupporterTier';
import QueryContent from '@/materials/dashboard/QueryContent/QueryContent';
import ConDay from '@/materials/dashboard/start/ConDay/ConDay';
import EventsCard from '@/materials/dashboard/start/EventsCard/EventsCard';
import LeadersStart from '@/materials/dashboard/start/LeadersStart/LeadersStart';
import type { LeadersAccess } from '@/materials/dashboard/start/LeadersStart/LeadersStart';
import NextShiftCard from '@/materials/dashboard/start/NextShiftCard/NextShiftCard';
import type { UpcomingShift } from '@/materials/dashboard/start/NextShiftCard/NextShiftCard';
import PlannedEvents from '@/materials/dashboard/start/PlannedEvents/PlannedEvents';
import TodoCard from '@/materials/dashboard/start/TodoCard/TodoCard';

// The member's first shift still to come over all their cons, or undefined without one.
const findFirstShift = (editions: LoadedConEdition[], now: Date): UpcomingShift | undefined => {
	let first: UpcomingShift | undefined;

	for (const edition of editions) {
		const shift = findNextOwnShift(edition, now);

		if (shift && (!first || shift.startsAt < first.shift.startsAt)) {
			first = {
				edition,
				shift,
			};
		}
	}

	return first;
};

// The greeting for the time of day ("Goedemiddag").
const getGreeting = (now: Date): string => {
	const hour = now.getHours();

	if (hour < 12) {
		return 'Goedemorgen';
	}

	if (hour < 18) {
		return 'Goedemiddag';
	}

	return 'Goedenavond';
};

// Whether the member has a place on an event's list: a spot, an offered spot or the waiting list.
const isOwnEvent = (loaded: LoadedEvent): boolean => loaded.ownStatus !== undefined;

// The most coming events "Op de planning" shows; "Alles" leads to the rest.
const MAX_PLANNED_EVENTS = 10;

// Who Start is for, which decides how it greets.
type StartViewer = {
	// Whether they may change "Evenementen", for "Goed gedaan" after their own shifts of a con day.
	canEditEvents: boolean;
	// Whether it is a member's Start (not the event team's, not a leader's): "Hoi" at every width, and how many events
	// they go to.
	isMember: boolean;
	// Whether the screen is a phone, where every Start greets with "Hoi".
	isPhone: boolean;
};

// The header: a greeting with today's date ("Donderdag 19 november"). A member is greeted with "Hoi" at every width,
// large on the page colour above the white panel ('hero'), and once Start has loaded the date line says how many
// coming events they have a place on; the others are greeted by the time of day, kept short on a phone, in the panel.
// On a con day, once Start has loaded, the page wishes luck in the panel, and once the member's own shifts of the day
// are over, says well done. The name comes from the member's card once it has loaded, which follows a new name at
// once; the layout's only after reloading.
const getStartHeader = (name: string, frame: StartFrame | undefined, viewer: StartViewer, now: Date): DashboardPageHeader => {
	const weekdayDay = formatDate(now, 'weekdayDay');
	const today = weekdayDay.charAt(0).toUpperCase() + weekdayDay.slice(1);
	const firstName = getFirstName(name);
	const conToday = frame?.conToday;
	let title = viewer.isMember || viewer.isPhone ? `Hoi ${firstName}` : `${getGreeting(now)}, ${firstName}`;

	if (conToday && !viewer.canEditEvents && isOwnDayDone(conToday.edition, conToday.day, now)) {
		title = `Goed gedaan, ${firstName}!`;
	} else if (conToday) {
		title = `Succes vandaag, ${firstName}!`;
	}

	if (!viewer.isMember || conToday) {
		return {
			title,
			facts: [
				{
					text: today,
					icon: 'calendar',
				},
			],
		};
	}

	const ownEventCount = frame?.events.filter(isOwnEvent).length ?? 0;
	const facts: MetaItem[] = [{ text: today }];

	if (ownEventCount > 0) {
		facts.push({ text: ownEventCount === 1 ? 'je gaat naar 1 event' : `je gaat naar ${ownEventCount} events` });
	}

	return {
		title,
		facts,
		variant: 'hero',
	};
};

// What a module opens, from its pages in the menu: "Pagina’s, posts, media en enquêtes". With read access only, the
// line says so first.
const formatModulePages = (module: DashboardModule): string => {
	const pages = module.pages.map((page, index) => (index === 0 ? page.label : page.label.toLowerCase()));
	const list = formatList(pages);

	return module.access === 'read' ? `Alleen lezen · ${list}` : list;
};

type NewForYouCardProps = {
	// The modules a new internal role opened, in menu order.
	items: DashboardModule[];
};

// "Nieuw voor jou": for two weeks after "Beheer" gives the member an internal role, the modules it opened, each with
// what is in it and a link there.
const NewForYouCard = ({ items }: NewForYouCardProps) => (
	<Columns>
		<Column
			span={{
				default: 12,
			}}
		>
			<Card title="Nieuw voor jou">
				{items.map((module) => (
					<ListItem
						key={module.url}
						title={module.label}
						sub={formatModulePages(module)}
						icon={module.icon}
						url={module.url}
						trailingIcon="arrow-right"
					/>
				))}
			</Card>
		</Column>
	</Columns>
);

type OwnColumnProps = {
	// Their next shift, on top of the column. Defaults to none: there is none.
	upcoming?: UpcomingShift;
	// The moment the page shows, for the next shift.
	now: Date;
};

// The event team's own things, on the right on a desktop: their next shift with what to do before it, and their
// status.
const OwnColumn = ({
	upcoming,
	now,
}: OwnColumnProps) => (
	<Column
		span={{
			default: 12,
			desktop: 5,
		}}
	>
		<Stack>
			{upcoming && (
				<NextShiftCard
					upcoming={upcoming}
					now={now}
				/>
			)}
			<TodoCard edition={upcoming?.edition} />
			<OwnStatus />
		</Stack>
	</Column>
);

type EventTeamStartProps = {
	// The coming events, in the order they happen.
	events: LoadedEvent[];
	// The member's next shift. Defaults to none.
	upcoming?: UpcomingShift;
	// The moment the page shows.
	now: Date;
};

// Start for whoever plans events: the coming events with the drafts and how many signed up, beside their own column.
const EventTeamStart = ({
	events,
	upcoming,
	now,
}: EventTeamStartProps) => (
	<Columns className="start-grid">
		<Column
			span={{
				default: 12,
				desktop: 7,
			}}
		>
			<EventsCard
				title="Komend"
				link={{
					value: 'Evenementen',
					url: EVENTS_URL,
				}}
				items={events}
			/>
		</Column>
		<OwnColumn
			upcoming={upcoming}
			now={now}
		/>
	</Columns>
);

type MemberComingProps = {
	// The coming events, in the order they happen.
	events: LoadedEvent[];
	// The member's next shift. Defaults to none.
	upcoming?: UpcomingShift;
	// The moment the page shows.
	now: Date;
};

// What comes for a member, on the page colour under the greeting: with a shift coming that shift and what to do
// before it on top, then what is planned with their own events first.
const MemberComing = ({
	events,
	upcoming,
	now,
}: MemberComingProps) => {
	const ownEvents = events.filter(isOwnEvent);
	const otherEvents = events.filter((loaded) => !isOwnEvent(loaded));
	const plannedEvents = [...ownEvents, ...otherEvents].slice(0, MAX_PLANNED_EVENTS);

	return (
		<Stack>
			{upcoming && (
				<Columns>
					<Column
						span={{
							default: 12,
							desktop: 4,
						}}
					>
						<NextShiftCard
							upcoming={upcoming}
							now={now}
						/>
					</Column>
					<Column
						span={{
							default: 12,
							desktop: 8,
						}}
					>
						<TodoCard edition={upcoming.edition} />
					</Column>
				</Columns>
			)}
			{!upcoming && <TodoCard />}
			<PlannedEvents items={plannedEvents.map((loaded) => toEventCard(loaded, now))} />
		</Stack>
	);
};

type MemberStatusRowProps = {
	// What the member gave on Ko-fi, for "Supporter". Defaults to none while their card has not loaded, or when it
	// failed, which "Je status" beside it says.
	support?: OwnSupport;
};

// The member's status, supporter tier and badges, in the white panel in the columns of the cards; on a phone only
// their status.
const MemberStatusRow = ({ support }: MemberStatusRowProps) => (
	<Columns className="start-own">
		<Column
			span={{
				default: 12,
				desktop: 4,
			}}
		>
			<OwnStatus />
		</Column>
		<Column
			span={{
				default: 12,
				desktop: 4,
			}}
			className="is-hidden"
		>
			{support && (
				<SupporterTier
					support={support}
					layout="row"
				/>
			)}
		</Column>
		<Column
			span={{
				default: 12,
				desktop: 4,
			}}
			className="is-hidden"
		>
			<BadgeStamps layout="row" />
		</Column>
	</Columns>
);

// A member is greeted on the page colour above the white panel, with what is planned under the greeting, their own
// events first, and in the panel their status, supporter tier and badges; whoever plans events (edit access to
// "Evenementen") sees the coming events with the drafts and how many signed up, beside their status. With access to
// "Leden" (the yakuza) and to "Berichten" (the Oyabun) Start becomes LeadersStart: what they can arrange.
// Someone on a con's staff sees their next shift and what to do before it ("Te doen"); on the con day itself the shift
// is the page (ConDay). The events and cons come from the same queries as "Evenementen", so the numbers agree.
const StartPage = () => {
	const dashboard = useDashboard();
	const { modules, own } = dashboard;
	// On a phone Start greets with "Hoi" and, on a con day, puts what matters now first. The dashboard draws a page only
	// in the browser, once it knows who is signed in, so the width is known at the first render.
	const isPhone = useMediaQuery(PHONE_QUERY);
	// Which blocks show follows the access that my_access() gives per module, never a rank name. Access to "Leden"
	// makes the yakuza's version; "Berichten › Formulieren", which only the Oyabun opens, the Oyabun's. That is the
	// page, not the module: whoever may hold a mailbox, and every web developer, opens "Berichten" without "Formulieren".
	// The database still decides what each block may read.
	const canOpenMembers = getModuleAccess(modules, 'members') !== 'none';
	const leadersAccess: LeadersAccess | undefined = canOpenMembers
		? {
			canOpenMembers,
			canOpenMoney: getModuleAccess(modules, 'money') !== 'none',
			canOpenMessages: !isClosedToViewer(dashboard, FORMS_URL),
			canOpenContent: getModuleAccess(modules, 'content') !== 'none',
		}
		: undefined;
	const frame = useStartFrame(own, leadersAccess);
	// The card "Jij" shows, which "Je status" reads too, for the name in the header and the member's "Supporter".
	const ownCard = useQuery(ownCardQuery(own));
	const now = new Date();
	// Whoever may change "Evenementen" plans events, so sees the drafts and the numbers.
	const canEditEvents = hasEditAccess(modules, 'events');
	const viewer: StartViewer = {
		canEditEvents,
		isMember: !leadersAccess && !canEditEvents,
		isPhone,
	};
	const header = getStartHeader(ownCard.data?.name ?? own.name, frame.data, viewer, now);

	// What a member's Start shows on the page colour under the greeting, once Start has loaded.
	const renderMemberComing = ({ events, editions }: StartFrame) => (
		<MemberComing
			events={events}
			upcoming={findFirstShift(editions, now)}
			now={now}
		/>
	);

	return (
		<div className="start">
			<DashboardPage
				{...header}
				query={frame}
				failedText="Start is niet geladen."
				heroContent={header.variant === 'hero' ? renderMemberComing : undefined}
			>
				{({ events, editions, conToday, newModuleKeys, leaders }) => {
					const upcoming = findFirstShift(editions, now);

					// On a con day the shift is the page.
					if (conToday) {
						return (
							<ConDay
								edition={conToday.edition}
								today={conToday.day}
								scans={conToday.scans}
								canEditEvents={canEditEvents}
								isPhone={isPhone}
								now={now}
							/>
						);
					}

					return (
						<>
							<QueryContent
								query={newModuleKeys}
								failedText="Nieuw voor jou is niet geladen."
							>
								{(keys) => {
									// Only modules the member can open: the access comes from my_access(), through the map of the
									// layout.
									const newModules = filterModulesByKeys(dashboard, keys).filter((module) => module.access !== 'none');

									return newModules.length > 0 && <NewForYouCard items={newModules} />;
								}}
							</QueryContent>
							{leadersAccess && (
								<QueryContent
									query={leaders}
									failedText="Start is niet geladen."
								>
									{(data) => (
										<LeadersStart
											access={leadersAccess}
											data={data}
											events={events}
											upcoming={upcoming}
											now={now}
											canEditEvents={canEditEvents}
											isPhone={isPhone}
										/>
									)}
								</QueryContent>
							)}
							{!leadersAccess && canEditEvents && (
								<EventTeamStart
									events={events}
									upcoming={upcoming}
									now={now}
								/>
							)}
							{viewer.isMember && <MemberStatusRow support={ownCard.data?.support} />}
						</>
					);
				}}
			</DashboardPage>
		</div>
	);
};

export default StartPage;
