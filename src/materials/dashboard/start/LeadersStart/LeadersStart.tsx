import type { LoadedEvent } from '@/data/events/events';
import type { LeadersStartData, MembersWish, OwnThing } from '@/data/start/leadersStart';
import { buildEventPageUrl } from '@/lib/events/buildEventUrls';
import { formatDate, formatWhen } from '@/lib/formatDates';
import { formatEuros } from '@/lib/formatEuros';
import { TOPICS } from '@/lib/messages/messageTopics';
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
import type { UpcomingShift } from '@/materials/dashboard/start/StartCards/StartCards';
import { EventsCard, NextShiftCard } from '@/materials/dashboard/start/StartCards/StartCards';

// "Start" for the yakuza and the Oyabun: on top of what the event team sees, what they can arrange. Which version
// shows follows the access per module (StartPage), never a rank name.

const PLAN_EVENT_URL = '/dashboard/evenementen/plannen/';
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

const capitalize = (text: string): string => `${text.charAt(0).toUpperCase()}${text.slice(1)}`;

type QuickLinksProps = {
	// 'tiles' puts the links side by side as squares (a normal day); 'rows' as compact rows with the count on the right
	// (a quiet week, beside the coming events). A square too narrow for its words becomes a row as well (StartPage.scss).
	layout: 'tiles' | 'rows';
	// The number of tickets opened this week.
	ticketsThisWeek: number;
	// The number of members, for the row "Leden" in a quiet week.
	memberCount: number;
	// Whether to add "Nieuw evenement", for whoever may plan events. In a quiet week it stands in the nudge instead.
	canPlanEvents: boolean;
	// Opens the search (⌘K), for "Een lid zoeken".
	onSearchMember: () => void;
};

// One way in, after "Een lid zoeken".
type QuickLink = {
	title: string;
	// The count or the hint beside the title ("9 deze week").
	sub: string;
	icon: IconName;
	url: string;
};

// "Snel naar": the ways into "Leden" a yakuza needs most, and a new event. "Een lid zoeken" opens the search of the
// dashboard, which says ⌘K on a computer and "Op naam" where there is no keyboard.
const QuickLinks = ({
	layout,
	ticketsThisWeek,
	memberCount,
	canPlanEvents,
	onSearchMember,
}: QuickLinksProps) => {
	const links: QuickLink[] = [
		{
			title: 'Tickets',
			sub: `${NUMBER_FORMAT.format(ticketsThisWeek)} deze week`,
			icon: 'ticket',
			url: TICKETS_URL,
		},
	];

	if (layout === 'tiles' && canPlanEvents) {
		links.push({
			title: 'Nieuw evenement',
			sub: 'Meetup of online',
			icon: 'plus',
			url: PLAN_EVENT_URL,
		});
	} else {
		links.push({
			title: 'Leden',
			sub: NUMBER_FORMAT.format(memberCount),
			icon: 'users',
			url: MEMBERS_URL,
		});
	}

	return (
		<Card title="Snel naar">
			<div className={`start-quick is-${layout}`}>
				<ul className="start-quick-list">
					<li className="start-quick-item">
						<Interactive onClick={onSearchMember}>
							<Icon name="search" />
							<span className="start-quick-title">Een lid zoeken</span>
							<span className="start-quick-sub">
								<span className="start-quick-key">⌘K</span>
								<span className="start-quick-words">Op naam</span>
							</span>
						</Interactive>
					</li>
					{links.map((link) => (
						<li key={link.title} className="start-quick-item">
							<Interactive url={link.url}>
								<Icon name={link.icon} />
								<span className="start-quick-title">{link.title}</span>
								<span className="start-quick-sub">{link.sub}</span>
							</Interactive>
						</li>
					))}
				</ul>
			</div>
		</Card>
	);
};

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
			<ul className="start-rows">
				{items.map((thing) => {
					const isClaim = thing.kind === 'claim';
					const status = isClaim ? CLAIM_STATUSES[thing.claim.status] : undefined;
					const isLive = !isClaim && thing.event.event.status === 'published';

					return (
						<li key={isClaim ? `claim-${thing.claim.id}` : `host-${thing.event.event.id}`} className="start-row">
							<Interactive url={isClaim ? OWN_CLAIMS_URL : buildEventPageUrl(thing.event.event.id)}>
								<span className="start-row-icon">
									<Icon name={isClaim ? 'file' : 'calendar'} />
								</span>
								<span className="start-row-text">
									<span className="start-row-title">{isClaim ? thing.claim.description : thing.event.event.name}</span>
									<span className="start-row-sub">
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
			<p className="body is-small start-note">
				{`Uit de enquête ${wish.surveyTitle} · ${NUMBER_FORMAT.format(wish.responses)} antwoorden`}
			</p>
		</Card>
	);
};

type QuietWeekProps = {
	// The newest survey, for "Ideeën uit de enquête". Defaults to none: that button stays away.
	wish?: MembersWish;
	// Whether to show "Nieuw evenement", for whoever may plan events.
	canPlanEvents: boolean;
};

// "Een rustige week": no con and no shift for the yakuza, so Amelia nudges them to organise something, with the ideas
// members gave in the newest survey.
const QuietWeek = ({
	wish,
	canPlanEvents,
}: QuietWeekProps) => {
	let ideasUrl: string | undefined;

	if (wish?.openQuestionId) {
		ideasUrl = buildSurveyAnswersUrl(wish.surveyId, wish.openQuestionId);
	} else if (wish) {
		ideasUrl = buildSurveyPageUrl(wish.surveyId);
	}

	return (
		<div
			className="start-quiet"
			data-colorset="primary"
		>
			<div className="start-quiet-text">
				<p className="body is-small start-quiet-label">Een rustige week</p>
				<Title
					value="Geen con en geen shift voor jou. Zin om iets te organiseren?"
					size={3}
					element="p"
				/>
				<div className="start-quiet-actions">
					{canPlanEvents && (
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

type LeadersStartProps = {
	// What the blocks show (loadLeadersStart).
	data: LeadersStartData;
	// The coming events, in the order they happen.
	events: LoadedEvent[];
	// The member's next shift. Defaults to none.
	upcoming?: UpcomingShift;
	// The moment the page shows.
	now: Date;
	// Whether the viewer has edit access to "Evenementen": then "Nieuw evenement" shows.
	canPlanEvents: boolean;
	// Whether the viewer has access to "Berichten", which only the Oyabun has: then the version with the four numbers.
	isOyabun: boolean;
	// How many coming events the card "Komend" lists.
	agendaLength: number;
	// Opens the search (⌘K), for "Een lid zoeken" in "Snel naar".
	onSearchMember: () => void;
	// Whether the screen is a phone, where the Oyabun's numbers and declarations use shorter words ("Te betalen"
	// instead of "Te betalen · samen € 112,40").
	isPhone: boolean;
};

// The yakuza sees what is coming, their shift, quick ways into "Leden" ("Snel naar") and their own things ("Van jou");
// in a week without a con or a shift a nudge to organise something, with what members want according to the newest
// survey. The Oyabun sees four numbers first, then the coming events, the declarations to pay and the new messages.
// The Oyabun's Start shows no shift: their shift is on the con day itself and under "Evenementen". On a phone the cards
// stand one under the other (StartPage.scss): for the yakuza the shift first, then "Snel naar", then the rest; for the
// Oyabun the four numbers, then "Komend", "Declaraties" and "Berichten".
const LeadersStart = ({
	data,
	events,
	upcoming,
	now,
	canPlanEvents,
	isOyabun,
	agendaLength,
	onSearchMember,
	isPhone,
}: LeadersStartProps) => {
	const coming = events.slice(0, agendaLength);
	const weekEnd = now.getTime() + QUIET_WEEK_DAYS * 24 * 60 * 60 * 1000;
	const hasConThisWeek = events.some((loaded) => loaded.event.kind === 'con' && loaded.startsAt.getTime() < weekEnd);
	const isQuietWeek = !isOyabun && !upcoming && !hasConThisWeek;
	const claims = data.claimsToPay ?? [];
	const forms = data.newForms ?? [];
	const nextEvent = events[0];
	const helpOutCount = forms.filter((form) => form.topic === 'help_mee').length;
	let claimsTotal = 0;

	for (const { claim } of claims) {
		claimsTotal += claim.amount_cents;
	}

	// "Te betalen · samen € 112,40", on a phone only "Te betalen".
	let claimsContext = 'Niets te betalen';

	if (claims.length > 0) {
		claimsContext = isPhone ? 'Te betalen' : `Te betalen · samen ${formatEuros(claimsTotal)}`;
	}

	// "+3 deze maand" beside the members, on a phone only "+3".
	const newMembers = `+${NUMBER_FORMAT.format(data.newMembersThisMonth ?? 0)}`;
	const newMembersText = isPhone ? newMembers : `${newMembers} deze maand`;

	// The next event: its day ("Za 21 nov", shorter on a phone), and its name with the gaps in its roster (not on a
	// phone).
	let nextEventDay = '–';
	let nextEventContext = 'Niets gepland';

	if (nextEvent) {
		const dayShape = isPhone ? 'shortDay' : 'shortWeekdayShortDay';
		const gaps = nextEvent.conCounts?.gaps;
		const gapsWord = gaps === 1 ? 'gat' : 'gaten';

		nextEventDay = capitalize(formatDate(nextEvent.startsAt, dayShape));
		nextEventContext = [
			nextEvent.event.name,
			!isPhone && gaps && `${gaps} ${gapsWord}`,
		].filter(Boolean).join(' · ');
	}

	if (isOyabun) {
		return (
			<Columns className="start-grid is-leaders">
				<Column
					span={{
						default: 6,
						desktop: 3,
					}}
					className="start-number"
				>
					<NumberTile
						label="Leden"
						value={NUMBER_FORMAT.format(data.memberCount ?? 0)}
						change={data.newMembersThisMonth
							? {
								value: newMembersText,
								tone: 'good',
							}
							: undefined}
					/>
				</Column>
				<Column
					span={{
						default: 6,
						desktop: 3,
					}}
					className="start-number is-fourth"
				>
					<NumberTile
						label={isPhone ? 'Volgende' : 'Volgende evenement'}
						value={nextEventDay}
						context={nextEventContext}
					/>
				</Column>
				<Column
					span={{
						default: 6,
						desktop: 3,
					}}
					className="start-number"
				>
					<NumberTile
						label="Declaraties"
						value={NUMBER_FORMAT.format(claims.length)}
						context={claimsContext}
					/>
				</Column>
				<Column
					span={{
						default: 6,
						desktop: 3,
					}}
					className="start-number"
				>
					<NumberTile
						label="Berichten"
						value={NUMBER_FORMAT.format(forms.length)}
						context={helpOutCount > 0 && !isPhone ? `Nieuw · ${helpOutCount} voor Help mee` : 'Nieuw'}
					/>
				</Column>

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
							linkLabel="Evenementen"
							items={coming}
						/>
						<Card
							className="is-last"
							title="Berichten"
							link={{
								value: 'Berichten',
								url: MESSAGES_URL,
							}}
						>
							{forms.length === 0 && <p className="body is-small">Geen nieuwe berichten.</p>}
							{forms.length > 0 && (
								<ul className="start-rows">
									{forms.slice(0, LIST_LENGTH).map((form) => (
										<li key={form.id} className="start-row">
											<Interactive url={`${MESSAGES_URL}?id=${form.id}`}>
												<span className="start-row-icon">
													<Icon name="mail" />
												</span>
												<span className="start-row-text">
													<span className="start-row-title">{form.message}</span>
													<span className="start-row-sub">
														{`${TOPICS.find((topic) => topic.value === form.topic)?.label ?? ''} · ${form.name}`}
													</span>
												</span>
												<span className="start-row-end">{formatWhen(form.created_at, 'time')}</span>
											</Interactive>
										</li>
									))}
								</ul>
							)}
						</Card>
					</Stack>
				</Column>
				<Column
					span={{
						default: 12,
						desktop: 6,
					}}
				>
					<Card
						title="Declaraties"
						link={{
							value: 'Declaraties',
							url: CLAIMS_URL,
						}}
					>
						{claims.length === 0 && <p className="body is-small">Er wacht niets op betaling.</p>}
						{claims.length > 0 && (
							<ul className="start-rows">
								{claims.slice(0, LIST_LENGTH).map(({ claim, person, group }) => (
									<li key={claim.id} className="start-row">
										<Interactive url={CLAIMS_URL}>
											<Avatar
												src={person?.avatarUrl}
												size={40}
											/>
											<span className="start-row-text">
												<span className="start-row-title">{person?.name ?? 'Onbekend'}</span>
												<span className="start-row-sub">{isPhone ? claim.description : `${claim.description} · ${group}`}</span>
											</span>
											<span className="start-row-end is-strong">{formatEuros(claim.amount_cents)}</span>
										</Interactive>
									</li>
								))}
							</ul>
						)}
					</Card>
				</Column>
			</Columns>
		);
	}

	return (
		<Columns className="start-grid is-leaders">
			{isQuietWeek && (
				<Column span={12}>
					<QuietWeek
						wish={data.wish}
						canPlanEvents={canPlanEvents}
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
						linkLabel="Evenementen"
						items={coming}
					/>
					{!isQuietWeek && (
						<div className="start-quick-links">
							<QuickLinks
								layout="tiles"
								ticketsThisWeek={data.ticketsThisWeek ?? 0}
								memberCount={data.memberCount ?? 0}
								canPlanEvents={canPlanEvents}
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
							canPlanEvents={canPlanEvents}
							onSearchMember={onSearchMember}
						/>
					)}
					<OwnThingsCard items={data.ownThings} />
				</Stack>
			</Column>
		</Columns>
	);
};

export default LeadersStart;
