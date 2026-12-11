// LeadersStart is "Start" for the yakuza and the Oyabun: on top of what the event team sees, what they can arrange.
// Which version shows follows the access per module (StartPage), never a rank name. It loads what its blocks show
// itself, from the queries of their subjects, and shows nothing while they load.

import type { LoadedEvent } from '@/data/events/events';
import type { ClaimRow } from '@/data/money/claims';
import type { MoneyPerson } from '@/data/money/moneyPeople';
import { useLeadersStart } from '@/data/start/leadersStart';
import type { LeadersStartData } from '@/data/start/leadersStart';
import type { MembersWish } from '@/data/surveys/surveys';
import { useDashboard } from '@/hooks/useDashboard';
import { buildEventPageUrl, EVENTS_URL, PLAN_EVENT_URL } from '@/lib/events/buildEventUrls';
import { formatDate, formatWhen } from '@/lib/formatDates';
import { formatEuros } from '@/lib/formatEuros';
import { TOPICS } from '@/lib/messages/messageTopics';
import type { MessageTopic } from '@/lib/messages/messageTopics';
import { CLAIM_STATUSES } from '@/lib/money/claimStatuses';
import { buildSurveyAnswersUrl, buildSurveyPageUrl } from '@/lib/surveys/buildSurveyUrls';
import Avatar from '@/materials/basics/Avatar/Avatar';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';
import Stack from '@/materials/basics/Stack/Stack';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import Card from '@/materials/components/Card/Card';
import AnswerBars from '@/materials/dashboard/AnswerBars/AnswerBars';
import type { AnswerBar } from '@/materials/dashboard/AnswerBars/AnswerBars';
import NumberTile from '@/materials/dashboard/NumberTile/NumberTile';
import type { NumberTileProps } from '@/materials/dashboard/NumberTile/NumberTile';
import QueryContent from '@/materials/dashboard/QueryContent/QueryContent';
import EventsCard from '@/materials/dashboard/start/EventsCard/EventsCard';
import NextShiftCard from '@/materials/dashboard/start/NextShiftCard/NextShiftCard';
import type { UpcomingShift } from '@/materials/dashboard/start/NextShiftCard/NextShiftCard';

const MEMBERS_URL = '/dashboard/leden/';
const TICKETS_URL = '/dashboard/leden/tickets/';
const CLAIMS_URL = '/dashboard/geld/declaraties/';
const OWN_CLAIMS_URL = '/dashboard/jij/declaraties/';
const MESSAGES_URL = '/dashboard/berichten/';

// How many days ahead a con makes a week busy.
const QUIET_WEEK_DAYS = 7;

// How many rows the lists on "Start" show; the rest is one click away.
const LIST_LENGTH = 3;

const NUMBER_FORMAT = new Intl.NumberFormat('nl-NL');

type QuickLinksProps = {
	// 'tiles' puts the links side by side as squares (a normal day); 'rows' as compact rows with the count on the right
	// (a quiet week, beside the coming events). A square too narrow for its words becomes a row as well.
	layout: 'tiles' | 'rows';
	// The number of tickets opened this week.
	ticketsThisWeek: number;
	// The number of members, for the row "Leden" in a quiet week.
	memberCount: number;
	// Whether to add "Nieuw evenement", for whoever may plan events. In a quiet week it stands in the nudge instead.
	canEditEvents: boolean;
	// Opens the search (⌘K), for "Een lid zoeken".
	onSearchMember: () => void;
};

// One way in, after "Een lid zoeken".
type QuickLink = {
	// What it leads to ("Tickets").
	title: string;
	// The count or the hint beside the title ("9 deze week").
	sub: string;
	// The icon before the title.
	icon: IconName;
	// Where it leads.
	url: string;
};

// The ways in after "Een lid zoeken": "Tickets", then "Nieuw evenement" on a normal day for whoever may plan events,
// or else "Leden" with how many there are.
const buildQuickLinks = (layout: QuickLinksProps['layout'], ticketsThisWeek: number, memberCount: number, canEditEvents: boolean): QuickLink[] => {
	const tickets: QuickLink = {
		title: 'Tickets',
		sub: `${NUMBER_FORMAT.format(ticketsThisWeek)} deze week`,
		icon: 'ticket',
		url: TICKETS_URL,
	};

	if (layout === 'tiles' && canEditEvents) {
		return [tickets, {
			title: 'Nieuw evenement',
			sub: 'Meetup of online',
			icon: 'plus',
			url: PLAN_EVENT_URL,
		}];
	}

	return [tickets, {
		title: 'Leden',
		sub: NUMBER_FORMAT.format(memberCount),
		icon: 'users',
		url: MEMBERS_URL,
	}];
};

// "Snel naar": the ways into "Leden" a yakuza needs most, and a new event. "Een lid zoeken" opens the search of the
// dashboard, which says ⌘K on a computer and "Op naam" where there is no keyboard.
const QuickLinks = ({
	layout,
	ticketsThisWeek,
	memberCount,
	canEditEvents,
	onSearchMember,
}: QuickLinksProps) => {
	const links = buildQuickLinks(layout, ticketsThisWeek, memberCount, canEditEvents);

	return (
		<Card title="Snel naar">
			<div className={`leaders-start-quick is-${layout}`}>
				<ul className="leaders-start-quick-list">
					<li className="leaders-start-quick-item">
						<Interactive onClick={onSearchMember}>
							<Icon name="search" />
							<span className="leaders-start-quick-title">Een lid zoeken</span>
							<span className="leaders-start-quick-sub">
								<span className="leaders-start-quick-key">⌘K</span>
								<span className="leaders-start-quick-words">Op naam</span>
							</span>
						</Interactive>
					</li>
					{links.map((link) => (
						<li key={link.title} className="leaders-start-quick-item">
							<Interactive url={link.url}>
								<Icon name={link.icon} />
								<span className="leaders-start-quick-title">{link.title}</span>
								<span className="leaders-start-quick-sub">{link.sub}</span>
							</Interactive>
						</li>
					))}
				</ul>
			</div>
		</Card>
	);
};

// One of the member's own things: a declaration on its way, or a coming event they host a part of.
export type OwnThing =
	| { kind: 'claim'; claim: ClaimRow }
	| { kind: 'host'; event: LoadedEvent; time: string };

type OwnThingsCardProps = {
	// The member's declarations on their way and the events they host a part of.
	items: OwnThing[];
};

// "Van jou": the member's own things, each with where it stands.
const OwnThingsCard = ({ items }: OwnThingsCardProps) => (
	<Card
		title="Van jou"
		link={{
			value: 'Jij',
			url: OWN_CLAIMS_URL,
		}}
	>
		{items.length === 0 && <p className="body is-small">Niets dat op je wacht.</p>}
		{items.length > 0 && (
			<ul className="leaders-start-rows">
				{items.map((thing) => {
					const isClaim = thing.kind === 'claim';
					const status = isClaim ? CLAIM_STATUSES[thing.claim.status] : undefined;
					const isLive = !isClaim && thing.event.event.status === 'published';

					return (
						<li key={isClaim ? `claim-${thing.claim.id}` : `host-${thing.event.event.id}`} className="leaders-start-row">
							<Interactive url={isClaim ? OWN_CLAIMS_URL : buildEventPageUrl(thing.event.event.id)}>
								<span className="leaders-start-row-icon">
									<Icon name={isClaim ? 'file' : 'calendar'} />
								</span>
								<span className="leaders-start-row-text">
									<span className="leaders-start-row-title">{isClaim ? thing.claim.description : thing.event.event.name}</span>
									<span className="leaders-start-row-sub">
										{isClaim
											? `Declaratie · ${formatEuros(thing.claim.amount_cents)}`
											: `Jij bent host · ${formatDate(thing.event.startsAt, 'weekday')} ${thing.time}`}
									</span>
								</span>
								<Tag
									value={status?.label ?? (isLive ? 'Live' : 'Concept')}
									tone={status?.tone ?? (isLive ? 'good' : 'default')}
									isPill
								/>
							</Interactive>
						</li>
					);
				})}
			</ul>
		)}
	</Card>
);

type MembersWishCardProps = {
	// The first choice question of the newest survey, with its numbers.
	wish: MembersWish;
};

// The most picked choices of a question, highest first, as many as Start shows.
const findTopChoices = (wish: MembersWish): AnswerBar[] => {
	const bars = wish.choices.map((label, place) => ({
		label,
		count: wish.counts[place] ?? 0,
	}));

	return bars.toSorted((first, second) => second.count - first.count).slice(0, LIST_LENGTH);
};

// "Wat leden willen": the three most picked choices of the newest survey's first choice question, as bars.
const MembersWishCard = ({ wish }: MembersWishCardProps) => {
	return (
		<Card
			title="Wat leden willen"
			link={{
				value: 'Resultaten',
				url: buildSurveyPageUrl(wish.surveyId),
			}}
		>
			<AnswerBars
				items={findTopChoices(wish)}
				total={wish.answered}
			/>
			<p className="body is-small leaders-start-note">
				{`Uit de enquête ${wish.surveyTitle} · ${NUMBER_FORMAT.format(wish.responses)} antwoorden`}
			</p>
		</Card>
	);
};

// Where "Ideeën uit de enquête" leads: the answers to the newest survey's open question, or else the survey's results.
// Undefined without a survey.
const findIdeasUrl = (wish: MembersWish | undefined): string | undefined => {
	if (wish?.openQuestionId) {
		return buildSurveyAnswersUrl(wish.surveyId, wish.openQuestionId);
	}

	if (wish) {
		return buildSurveyPageUrl(wish.surveyId);
	}

	return undefined;
};

type QuietWeekProps = {
	// The newest survey, for "Ideeën uit de enquête". Defaults to none: that button stays away.
	wish?: MembersWish;
	// Whether to show "Nieuw evenement", for whoever may plan events.
	canEditEvents: boolean;
};

// "Een rustige week": no con and no shift for the yakuza, so Amelia nudges them to organise something, with the ideas
// members gave in the newest survey.
const QuietWeek = ({
	wish,
	canEditEvents,
}: QuietWeekProps) => {
	const ideasUrl = findIdeasUrl(wish);

	return (
		<div
			className="leaders-start-quiet"
			data-colorset="primary"
		>
			<div className="leaders-start-quiet-text">
				<p className="body is-small leaders-start-quiet-label">Een rustige week</p>
				<Title
					value="Geen con en geen shift voor jou. Zin om iets te organiseren?"
					size={3}
					element="p"
				/>
				<div className="leaders-start-quiet-actions">
					{canEditEvents && (
						<Button
							value="Nieuw evenement"
							variant="primary"
							size="small"
							icon="plus"
							iconPosition="end"
							url={PLAN_EVENT_URL}
						/>
					)}
					{ideasUrl && (
						<Button
							value="Ideeën uit de enquête"
							variant="secondary"
							size="small"
							url={ideasUrl}
						/>
					)}
				</div>
			</div>
			<Media
				variant="plain"
				src="/media/amelia-gluurt.webp"
				alt=""
				size={160}
				ratio="1by1"
			/>
		</div>
	);
};

// The Oyabun's four numbers, as the tiles show them.
type OyabunNumberTiles = {
	// "Leden", with how many joined this month.
	members: NumberTileProps;
	// "Volgende evenement", with its name and the gaps in its roster.
	nextEvent: NumberTileProps;
	// "Declaraties" waiting to be paid, with their total.
	claims: NumberTileProps;
	// "Berichten" not read yet, with how many are for "Help mee".
	messages: NumberTileProps;
};

// The tile of the next event: its day ("Za 21 nov", shorter on a phone), and its name with the gaps in its roster (not
// on a phone).
const buildNextEventTile = (nextEvent: LoadedEvent | undefined, isPhone: boolean): NumberTileProps => {
	const label = isPhone ? 'Volgende' : 'Volgende evenement';

	if (!nextEvent) {
		return {
			label,
			value: '–',
			context: 'Niets gepland',
		};
	}

	const day = formatDate(nextEvent.startsAt, isPhone ? 'shortDay' : 'shortWeekdayShortDay');
	const gaps = nextEvent.conCounts?.gaps;
	const gapsWord = gaps === 1 ? 'gat' : 'gaten';

	return {
		label,
		value: `${day.charAt(0).toUpperCase()}${day.slice(1)}`,
		context: [
			nextEvent.event.name,
			!isPhone && gaps && `${gaps} ${gapsWord}`,
		].filter(Boolean).join(' · '),
	};
};

// The Oyabun's four numbers. On a phone the words are shorter: "+3" instead of "+3 deze maand", "Te betalen" instead
// of "Te betalen · samen € 112,40", and no "Help mee".
const buildOyabunNumbers = (data: LeadersStartData, events: LoadedEvent[], isPhone: boolean): OyabunNumberTiles => {
	const claims = data.claimsToPay ?? [];
	const forms = data.newForms ?? [];
	const helpOutCount = forms.filter((form) => form.topic === 'help_mee').length;
	const newMembers = `+${NUMBER_FORMAT.format(data.newMembersThisMonth ?? 0)}`;
	let claimsTotal = 0;
	let claimsContext = 'Niets te betalen';

	for (const { claim } of claims) {
		claimsTotal += claim.amount_cents;
	}

	if (claims.length > 0) {
		claimsContext = isPhone ? 'Te betalen' : `Te betalen · samen ${formatEuros(claimsTotal)}`;
	}

	return {
		members: {
			label: 'Leden',
			value: NUMBER_FORMAT.format(data.memberCount ?? 0),
			change: data.newMembersThisMonth
				? {
					value: isPhone ? newMembers : `${newMembers} deze maand`,
					tone: 'good',
				}
				: undefined,
		},
		nextEvent: buildNextEventTile(events[0], isPhone),
		claims: {
			label: 'Declaraties',
			value: NUMBER_FORMAT.format(claims.length),
			context: claimsContext,
		},
		messages: {
			label: 'Berichten',
			value: NUMBER_FORMAT.format(forms.length),
			context: helpOutCount > 0 && !isPhone ? `Nieuw · ${helpOutCount} voor Help mee` : 'Nieuw',
		},
	};
};

type OyabunNumbersProps = {
	// What the blocks show (useLeadersStart).
	data: LeadersStartData;
	// The coming events, for the next one.
	events: LoadedEvent[];
	// Whether the screen is a phone: shorter words.
	isPhone: boolean;
};

// The Oyabun's four numbers on top: "Leden", "Volgende evenement", "Declaraties" and "Berichten". On a phone they stand
// two by two, with "Volgende" last.
const OyabunNumbers = ({
	data,
	events,
	isPhone,
}: OyabunNumbersProps) => {
	const numbers = buildOyabunNumbers(data, events, isPhone);

	return (
		<>
			<Column
				span={{
					default: 6,
					desktop: 3,
				}}
				className="leaders-start-number"
			>
				<NumberTile {...numbers.members} />
			</Column>
			<Column
				span={{
					default: 6,
					desktop: 3,
				}}
				className="leaders-start-number is-last"
			>
				<NumberTile {...numbers.nextEvent} />
			</Column>
			<Column
				span={{
					default: 6,
					desktop: 3,
				}}
				className="leaders-start-number"
			>
				<NumberTile {...numbers.claims} />
			</Column>
			<Column
				span={{
					default: 6,
					desktop: 3,
				}}
				className="leaders-start-number"
			>
				<NumberTile {...numbers.messages} />
			</Column>
		</>
	);
};

// A form from the site that is not read yet and still in the inbox.
export type NewForm = {
	id: number;
	name: string;
	message: string;
	topic: MessageTopic;
	created_at: string;
};

type NewMessagesCardProps = {
	// The forms not read yet, newest first.
	items: NewForm[];
};

// "Berichten": the newest forms not read yet, each with its topic, who sent it and when. On a phone it comes last.
const NewMessagesCard = ({ items }: NewMessagesCardProps) => (
	<Card
		className="is-last"
		title="Berichten"
		link={{
			value: 'Berichten',
			url: MESSAGES_URL,
		}}
	>
		{items.length === 0 && <p className="body is-small">Geen nieuwe berichten.</p>}
		{items.length > 0 && (
			<ul className="leaders-start-rows">
				{items.slice(0, LIST_LENGTH).map((form) => (
					<li key={form.id} className="leaders-start-row">
						<Interactive url={`${MESSAGES_URL}?id=${form.id}`}>
							<span className="leaders-start-row-icon">
								<Icon name="mail" />
							</span>
							<span className="leaders-start-row-text">
								<span className="leaders-start-row-title">{form.message}</span>
								<span className="leaders-start-row-sub">
									{`${TOPICS.find((topic) => topic.value === form.topic)?.label ?? ''} · ${form.name}`}
								</span>
							</span>
							<span className="leaders-start-row-end">{formatWhen(form.created_at, 'time')}</span>
						</Interactive>
					</li>
				))}
			</ul>
		)}
	</Card>
);

// A declaration waiting to be paid, with who asked for it and where it was for.
export type ClaimToPay = {
	claim: ClaimRow;
	person?: MoneyPerson;
	// The event it was for ("Dutch Comic Con winter"), or "Algemeen".
	group: string;
};

type ClaimsToPayCardProps = {
	// The declarations approved and waiting to be paid.
	items: ClaimToPay[];
	// Whether the screen is a phone: then without the event each one was for.
	isPhone: boolean;
};

// "Declaraties": the first declarations waiting to be paid, each with who paid, what for and how much.
const ClaimsToPayCard = ({
	items,
	isPhone,
}: ClaimsToPayCardProps) => (
	<Card
		title="Declaraties"
		link={{
			value: 'Declaraties',
			url: CLAIMS_URL,
		}}
	>
		{items.length === 0 && <p className="body is-small">Er wacht niets op betaling.</p>}
		{items.length > 0 && (
			<ul className="leaders-start-rows">
				{items.slice(0, LIST_LENGTH).map(({ claim, person, group }) => (
					<li key={claim.id} className="leaders-start-row">
						<Interactive url={CLAIMS_URL}>
							<Avatar
								src={person?.avatarUrl}
								size={40}
							/>
							<span className="leaders-start-row-text">
								<span className="leaders-start-row-title">{person?.name ?? 'Onbekend'}</span>
								<span className="leaders-start-row-sub">{isPhone ? claim.description : `${claim.description} · ${group}`}</span>
							</span>
							<span className="leaders-start-row-end is-strong">{formatEuros(claim.amount_cents)}</span>
						</Interactive>
					</li>
				))}
			</ul>
		)}
	</Card>
);

type OyabunStartProps = {
	// What the blocks show (useLeadersStart).
	data: LeadersStartData;
	// The coming events, in the order they happen.
	events: LoadedEvent[];
	// Whether the screen is a phone: shorter words in the numbers and the declarations.
	isPhone: boolean;
};

// The Oyabun's Start: four numbers first, then the coming events, the declarations to pay and the new messages. It
// shows no shift: the Oyabun's shift is on the con day itself and under "Evenementen". On a phone the cards stand one
// under the other: the four numbers, then "Komend", "Declaraties" and "Berichten".
const OyabunStart = ({
	data,
	events,
	isPhone,
}: OyabunStartProps) => (
	<Columns className="leaders-start">
		<OyabunNumbers
			data={data}
			events={events}
			isPhone={isPhone}
		/>
		<Column
			span={{
				default: 12,
				desktop: 6,
			}}
			className="is-unwrapped"
		>
			<Stack>
				<EventsCard
					title="Komend"
					link={{
						value: 'Evenementen',
						url: EVENTS_URL,
					}}
					items={events}
				/>
				<NewMessagesCard items={data.newForms ?? []} />
			</Stack>
		</Column>
		<Column
			span={{
				default: 12,
				desktop: 6,
			}}
		>
			<ClaimsToPayCard
				items={data.claimsToPay ?? []}
				isPhone={isPhone}
			/>
		</Column>
	</Columns>
);

type YakuzaStartProps = {
	// What the blocks show (useLeadersStart).
	data: LeadersStartData;
	// The coming events, in the order they happen.
	events: LoadedEvent[];
	// The member's next shift. Defaults to none.
	upcoming?: UpcomingShift;
	// The moment the page shows.
	now: Date;
	// Whether the viewer has edit access to "Evenementen": then "Nieuw evenement" shows.
	canEditEvents: boolean;
	// Opens the search (⌘K), for "Een lid zoeken" in "Snel naar".
	onSearchMember: () => void;
};

// The yakuza's Start: what is coming, their shift, quick ways into "Leden" ("Snel naar") and their own things ("Van
// jou"); in a week without a con or a shift a nudge to organise something, with what members want according to the
// newest survey. On a phone the cards stand one under the other: the shift first, then "Snel naar", then the rest.
const YakuzaStart = ({
	data,
	events,
	upcoming,
	now,
	canEditEvents,
	onSearchMember,
}: YakuzaStartProps) => {
	const weekEnd = now.getTime() + QUIET_WEEK_DAYS * 24 * 60 * 60 * 1000;
	const hasConThisWeek = events.some((loaded) => loaded.event.kind === 'con' && loaded.startsAt.getTime() < weekEnd);
	const isQuietWeek = !upcoming && !hasConThisWeek;

	return (
		<Columns className="leaders-start">
			{isQuietWeek && (
				<Column span={12}>
					<QuietWeek
						wish={data.wish}
						canEditEvents={canEditEvents}
					/>
				</Column>
			)}
			<Column
				span={{
					default: 12,
					desktop: 7,
				}}
				className="is-unwrapped"
			>
				<Stack>
					<EventsCard
						title="Komend"
						link={{
							value: 'Evenementen',
							url: EVENTS_URL,
						}}
						items={events}
					/>
					{!isQuietWeek && (
						<div className="leaders-start-quick-links">
							<QuickLinks
								layout="tiles"
								ticketsThisWeek={data.ticketsThisWeek ?? 0}
								memberCount={data.memberCount ?? 0}
								canEditEvents={canEditEvents}
								onSearchMember={onSearchMember}
							/>
						</div>
					)}
					{isQuietWeek && data.wish && <MembersWishCard wish={data.wish} />}
				</Stack>
			</Column>
			<Column
				span={{
					default: 12,
					desktop: 5,
				}}
				className="is-unwrapped"
			>
				<Stack>
					{upcoming && (
						<NextShiftCard
							upcoming={upcoming}
							now={now}
						/>
					)}
					{isQuietWeek && (
						<QuickLinks
							layout="rows"
							ticketsThisWeek={data.ticketsThisWeek ?? 0}
							memberCount={data.memberCount ?? 0}
							canEditEvents={canEditEvents}
							onSearchMember={onSearchMember}
						/>
					)}
					<OwnThingsCard items={data.ownThings} />
				</Stack>
			</Column>
		</Columns>
	);
};

// Which modules the member may open, from my_access().
export type LeadersAccess = {
	canOpenMembers: boolean;
	canOpenMoney: boolean;
	canOpenMessages: boolean;
	canOpenContent: boolean;
};

export type LeadersStartProps = {
	// Which modules the viewer may open: each block is only loaded with access to its module, and access to "Berichten ›
	// Formulieren" (canOpenMessages), which only the Oyabun has, makes the version with the four numbers.
	access: LeadersAccess;
	// The coming events, in the order they happen.
	events: LoadedEvent[];
	// The member's next shift, for the yakuza. Defaults to none.
	upcoming?: UpcomingShift;
	// The moment the page shows.
	now: Date;
	// Whether the viewer has edit access to "Evenementen": then "Nieuw evenement" shows.
	canEditEvents: boolean;
	// Whether the screen is a phone, where the Oyabun's numbers and declarations use shorter words ("Te betalen"
	// instead of "Te betalen · samen € 112,40").
	isPhone: boolean;
};

const LeadersStart = ({
	access,
	events,
	upcoming,
	now,
	canEditEvents,
	isPhone,
}: LeadersStartProps) => {
	const { own, openSearch } = useDashboard();
	const leaders = useLeadersStart(access, events, own.id);

	return (
		<QueryContent
			query={leaders}
			failedText="Start is niet geladen."
		>
			{(data) => {
				if (access.canOpenMessages) {
					return (
						<OyabunStart
							data={data}
							events={events}
							isPhone={isPhone}
						/>
					);
				}

				return (
					<YakuzaStart
						data={data}
						events={events}
						upcoming={upcoming}
						now={now}
						canEditEvents={canEditEvents}
						onSearchMember={openSearch}
					/>
				);
			}}
		</QueryContent>
	);
};

export default LeadersStart;
