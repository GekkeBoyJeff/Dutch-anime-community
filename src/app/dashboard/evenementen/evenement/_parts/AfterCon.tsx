'use client';

// 'use client' makes this component also run in the browser: it loads the con's numbers there, with the member's
// session.

import { useCallback, useEffect, useState } from 'react';

import { buildSiteUrl } from '@/lib/buildSiteUrl';
import { classNames } from '@/lib/classNames';
import { formatWeekday } from '@/lib/loadConvention';
import type { LoadedConvention } from '@/lib/loadConvention';
import { EUROS } from '@/lib/loadMoney';
import { getSupabase } from '@/lib/supabase';
import { isSurveyOpen } from '@/lib/surveyStatus';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Tag from '@/materials/basics/Tag/Tag';
import VisuallyHidden from '@/materials/basics/VisuallyHidden/VisuallyHidden';
import Card from '@/materials/components/Card/Card';
import InlineError from '@/materials/components/InlineError/InlineError';
import { notify } from '@/materials/components/Notification/Notification';
import NumberTile from '@/materials/dashboard/NumberTile/NumberTile';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import SendSurveyDialog from '@/materials/dashboard/SendSurveyDialog/SendSurveyDialog';
import type { Database } from '@/types/database.types';

import type { EventCosts } from '../_data/loadEventCosts';
import { loadEventCosts } from '../_data/loadEventCosts';

// The "Na afloop" tab of a con, for the event team: only what can be counted. The cards scanned (compared with the con
// before), the cards scanned for the first time, what it cost, and per day the scans per hour as a chart, for the
// roster of the next con. Beside it what is left to do: the survey, the open claims and the photos.

type Survey = Database['public']['Tables']['surveys']['Row'];
type SurveyAudience = Database['public']['Enums']['survey_audience'];

type AfterConProps = {
	// The con with its days.
	convention: LoadedConvention;
	// The address of the con's page, for the rows that lead to its "Kosten" and its "Enquête".
	conUrl: string;
	// Whether the viewer may open "Inhoud": the survey's results and the photos for the thank-you post. Without it those
	// rows are not there.
	canOpenContent: boolean;
	// Whether the viewer may make and send a survey: edit access to "Inhoud".
	canEditContent: boolean;
};

// What "Na afloop" counts: the scans of this con and the con before it, its costs, its survey and who handles claims.
type AfterConNumbers = {
	scanned: number;
	firstVisits: number;
	perHour: { day: string; hour: number; scans: number }[];
	previous?: {
		name: string;
		scanned: number;
	};
	costs: EventCosts;
	survey?: Survey;
	// Whether the survey takes answers now, as it was when the numbers were loaded.
	isSurveyOpen: boolean;
	// The treasurer's first name, for "2 open bij Eva".
	treasurer?: string;
};

// One row of "Nog te doen": a link, or a button that opens the survey dialog.
type AfterConTodo = {
	icon: IconName;
	title: string;
	sub: string;
	count?: number;
	url?: string;
	onClick?: () => void;
};

// The survey made for the dialog, with the number of its questions.
type SurveyInDialog = {
	survey: Survey;
	questionCount: number;
};

const NUMBER_FORMAT = new Intl.NumberFormat('nl-NL');

const CLOSING_DAY_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	weekday: 'long',
	day: 'numeric',
	month: 'long',
});

// Counts the scans of a con, and of the con that came before it to compare with, and loads its costs, its survey and
// the treasurer. The event team reads every con's scans and the costs of events (RLS); scans_per_hour groups the scans
// per hour in Dutch time.
const loadNumbers = async (convention: LoadedConvention): Promise<AfterConNumbers> => {
	const supabase = getSupabase();
	const { event } = convention.loaded;
	const [scansResult, perHourResult, previousResult, surveyResult, treasurerResult, costs] = await Promise.all([
		supabase.from('scans').select('is_first_visit').eq('event_id', event.id),
		supabase.rpc('scans_per_hour', { target_event: event.id }),
		supabase
			.from('events')
			.select('id, name')
			.eq('kind', 'con')
			.lt('starts_at', event.starts_at)
			.order('starts_at', { ascending: false })
			.limit(1)
			.maybeSingle(),
		supabase.from('surveys').select('*').eq('event_id', event.id).maybeSingle(),
		supabase.rpc('treasurer_name'),
		loadEventCosts(event.id),
	]);

	for (const result of [scansResult, perHourResult, previousResult, surveyResult, treasurerResult]) {
		if (result.error) {
			throw result.error;
		}
	}

	let previous: AfterConNumbers['previous'];

	if (previousResult.data) {
		const { count, error } = await supabase
			.from('scans')
			.select('id', {
				count: 'exact',
				head: true,
			})
			.eq('event_id', previousResult.data.id);

		if (error) {
			throw error;
		}

		previous = {
			name: previousResult.data.name,
			scanned: count ?? 0,
		};
	}

	const scans = scansResult.data ?? [];

	return {
		scanned: scans.length,
		firstVisits: scans.filter((scan) => scan.is_first_visit).length,
		perHour: perHourResult.data ?? [],
		previous,
		costs,
		survey: surveyResult.data ?? undefined,
		isSurveyOpen: surveyResult.data ? isSurveyOpen(surveyResult.data) : false,
		treasurer: treasurerResult.data ?? undefined,
	};
};

// The numbers on the axis of the chart: 0 and a few round steps up to at least the busiest hour, such as 0, 20, 40,
// 60, 80. A step is 1, 2 or 5 times a power of ten, and at least 1 (a card is scanned or not), so the lines fall on
// numbers people read at a glance.
const calculateAxisSteps = (top: number): number[] => {
	const roughStep = Math.max(top / 4, 1);
	const power = 10 ** Math.floor(Math.log10(roughStep));
	let step = power * 10;

	for (const factor of [1, 2, 5]) {
		if (power * factor >= roughStep) {
			step = power * factor;
			break;
		}
	}

	const ticks = [0];

	// At least one line above 0, also on a day without scans.
	while (ticks.length < 2 || (ticks.at(-1) ?? 0) < top) {
		ticks.push(ticks.length * step);
	}

	return ticks;
};

// The survey and the photos are only for who has access to "Inhoud"; the open claims are for the whole event team, as
// "Kosten" is.
const AfterCon = ({
	convention,
	conUrl,
	canOpenContent,
	canEditContent,
}: AfterConProps) => {
	const { days, staff } = convention;
	// Only those with an account can get a push, so the staff count for the survey leaves out names without one.
	const staffWithAccount = staff.filter((person) => person.memberId !== undefined).length;
	const [numbers, setNumbers] = useState<AfterConNumbers>();
	const [hasFailed, setHasFailed] = useState(false);
	const [dayIndex, setDayIndex] = useState(0);
	const [surveyInDialog, setSurveyInDialog] = useState<SurveyInDialog>();

	const showNumbers = useCallback(() => {
		loadNumbers(convention)
			.then(setNumbers)
			.catch(() => setHasFailed(true));
	}, [convention]);

	useEffect(() => {
		showNumbers();
	}, [showNumbers]);

	// Makes the survey with the fixed questions (or finds the draft made before) and opens the dialog with it.
	const handleOpenSurvey = async () => {
		const supabase = getSupabase();
		const { data: surveyId, error } = await supabase.rpc('create_con_survey', { target_event: convention.loaded.event.id });

		if (error) {
			notify({
				type: 'error',
				title: 'De enquête is niet gemaakt. Probeer het opnieuw.',
			});
			return;
		}

		const [surveyResult, questionsResult] = await Promise.all([
			supabase.from('surveys').select('*').eq('id', surveyId).single(),
			supabase.from('survey_questions').select('id', {
				count: 'exact',
				head: true,
			}).eq('survey_id', surveyId),
		]);

		if (surveyResult.error || questionsResult.error) {
			notify({
				type: 'error',
				title: 'De enquête is niet geladen. Probeer het opnieuw.',
			});
			return;
		}

		setSurveyInDialog({
			survey: surveyResult.data,
			questionCount: questionsResult.count ?? 0,
		});
	};

	const handleSend = async (audience: SurveyAudience) => {
		if (!surveyInDialog) {
			return;
		}

		const { error } = await getSupabase().rpc('send_survey', {
			target_survey: surveyInDialog.survey.id,
			audience,
		});

		setSurveyInDialog(undefined);

		if (error) {
			notify({
				type: 'error',
				title: 'Versturen lukte niet. Probeer het opnieuw.',
			});
			return;
		}

		notify({ title: 'Verstuurd. Wie het dashboard als app heeft, krijgt een push.' });
		showNumbers();
	};

	if (hasFailed) {
		return <InlineError text="De cijfers zijn niet geladen. Laad de pagina opnieuw." />;
	}

	if (!numbers) {
		return null;
	}

	const day = days[dayIndex];
	const hours: { hour: number; scans: number }[] = [];

	// Every hour the stand is open, also an hour without scans, so the bars line up with the clock.
	if (day) {
		const firstHour = Number(day.opensAt.slice(0, 2));
		const lastHour = Number(day.closesAt.slice(0, 2)) - (day.closesAt.endsWith(':00') ? 1 : 0);

		for (let hour = firstHour; hour <= lastHour; hour += 1) {
			const found = numbers.perHour.find((row) => row.day === day.day && row.hour === hour);

			hours.push({
				hour,
				scans: found?.scans ?? 0,
			});
		}
	}

	let busiest = hours[0];

	for (const hour of hours) {
		if (hour.scans > (busiest?.scans ?? 0)) {
			busiest = hour;
		}
	}

	const ticks = calculateAxisSteps(busiest?.scans ?? 0);
	const axisTop = ticks.at(-1) || 1;
	let change: { value: string; tone: 'good' | 'bad' | 'neutral' } | undefined;

	if (numbers.previous && numbers.previous.scanned > 0) {
		const percent = Math.round(((numbers.scanned - numbers.previous.scanned) / numbers.previous.scanned) * 100);

		change = {
			value: `${percent >= 0 ? '+' : ''}${percent}% op ${numbers.previous.name}`,
			tone: percent >= 0 ? 'good' : 'bad',
		};
	}

	const { costs, survey } = numbers;
	const openClaimCount = costs.openClaims.length;
	const costsContext = [
		costs.costs.length === 1 ? '1 kost' : `${costs.costs.length} kosten`,
		openClaimCount > 0 && `${openClaimCount} ${openClaimCount === 1 ? 'declaratie' : 'declaraties'} open`,
	].filter(Boolean).join(', ');
	const remaining: AfterConTodo[] = [];

	if (survey && survey.status !== 'draft' && canOpenContent) {
		const answersWord = survey.response_count === 1 ? 'antwoord' : 'antwoorden';

		// A date alone would be read as midnight UTC, which is the day before west of UTC; noon in the browser's own time
		// keeps the closing day right everywhere.
		remaining.push({
			icon: 'list',
			title: 'Enquête',
			sub: numbers.isSurveyOpen
				? `Loopt tot ${CLOSING_DAY_FORMAT.format(new Date(`${survey.closes_on}T12:00:00`))}`
				: `Gesloten · ${survey.response_count} ${answersWord}`,
			url: `${conUrl}&deel=enquete`,
		});
	} else if (canEditContent) {
		remaining.push({
			icon: 'list',
			title: 'Een enquête?',
			sub: 'Niet verplicht · de vaste vragen na een con',
			onClick: handleOpenSurvey,
		});
	}

	remaining.push({
		icon: 'file',
		title: 'Declaraties',
		sub: openClaimCount > 0
			? `${openClaimCount} open bij ${numbers.treasurer ?? 'de penningmeester'}`
			: 'Niets open voor deze con',
		count: openClaimCount || undefined,
		url: `${conUrl}&deel=kosten`,
	});

	if (canOpenContent) {
		remaining.push({
			icon: 'image',
			title: 'Foto\'s',
			sub: 'Voor de bedankpost van de redactie',
			url: '/dashboard/inhoud/media/',
		});
	}

	return (
		<Columns className="con-after">
			<Column
				span={{
					default: 6,
					tablet: 4,
				}}
			>
				<NumberTile
					label="Kaarten gescand"
					value={NUMBER_FORMAT.format(numbers.scanned)}
					change={change}
					context={change ? undefined : 'Elke kaart telt één keer per dag'}
				/>
			</Column>
			<Column
				span={{
					default: 6,
					tablet: 4,
				}}
			>
				<NumberTile
					label="Eerste keer bij de stand"
					value={NUMBER_FORMAT.format(numbers.firstVisits)}
					context="Kaarten die nog nooit gescand waren"
				/>
			</Column>
			<Column
				span={{
					default: 12,
					tablet: 4,
				}}
			>
				<NumberTile
					label="Kosten"
					value={EUROS.format(costs.totalCents / 100)}
					context={costsContext}
				/>
			</Column>

			<Column
				span={{
					default: 12,
					desktop: 7,
				}}
			>
				<Card
					variant="outline"
					title={`Drukste uren${day ? ` · ${formatWeekday(day).toLowerCase()}` : ''}`}
				>
					{days.length > 1 && (
						<SegmentedControl
							ariaLabel="Dag"
							value={String(dayIndex)}
							onValueChange={(value) => setDayIndex(Number(value))}
							items={days.map((item, index) => ({
								value: String(index),
								label: formatWeekday(item, true).charAt(0).toUpperCase() + formatWeekday(item, true).slice(1),
							}))}
						/>
					)}
					<div className="con-after-chart">
						<div className="con-after-chart-plot">
							{ticks.map((tick) => (
								<span
									key={tick}
									className="con-after-chart-line"
									style={{ insetBlockEnd: `${(tick / axisTop) * 100}%` }}
									aria-hidden="true"
								>
									<span className="body is-caption con-after-chart-label">{tick}</span>
								</span>
							))}
							<ol
								className="con-after-chart-bars"
								aria-label="Gescande kaarten per uur"
							>
								{hours.map((hour) => (
									<li
										key={hour.hour}
										className="con-after-chart-slot"
										title={`${hour.hour}:00 – ${hour.hour + 1}:00 · ${hour.scans} gescand`}
									>
										<span
											className={classNames('con-after-chart-bar', hour === busiest && hour.scans > 0 && 'is-busiest')}
											style={{ blockSize: `${(hour.scans / axisTop) * 100}%` }}
										/>
										<VisuallyHidden value={`${hour.hour}:00, ${hour.scans} gescand`} />
									</li>
								))}
							</ol>
						</div>
						<ol
							className="con-after-chart-hours"
							aria-hidden="true"
						>
							{hours.map((hour) => (
								<li
									key={hour.hour}
									className="body is-caption con-after-chart-hour"
								>
									{hour.hour}
								</li>
							))}
						</ol>
					</div>
					<p className="body is-small">
						{busiest && busiest.scans > 0
							? `Gescande kaarten per uur. Voor het rooster van de volgende keer: het drukst om ${busiest.hour}:00.`
							: 'Gescande kaarten per uur. Deze dag is er nog niets gescand.'}
					</p>
				</Card>
			</Column>

			<Column
				span={{
					default: 12,
					desktop: 5,
				}}
			>
				<Card
					variant="outline"
					title="Nog te doen"
				>
					<ul className="con-todo">
						{remaining.map((row) => (
							<li
								key={row.title}
								className="con-todo-item"
							>
								<Interactive
									url={row.url}
									onClick={row.onClick}
								>
									<span className="con-todo-icon">
										<Icon name={row.icon} />
									</span>
									<span className="con-todo-text">
										<span className="body is-small con-todo-title">{row.title}</span>
										<span className="body is-caption con-todo-sub">{row.sub}</span>
									</span>
									{row.count !== undefined && (
										<Tag
											value={String(row.count)}
											tone="count"
										/>
									)}
									<Icon name="chevron-right" />
								</Interactive>
							</li>
						))}
					</ul>
				</Card>
			</Column>

			{surveyInDialog && (
				<SendSurveyDialog
					title={surveyInDialog.survey.title}
					questionCount={surveyInDialog.questionCount}
					questionsNote="de vaste vragen na een con"
					items={[
						{
							value: 'scanned',
							label: 'Wie gescand werd',
							description: 'Bij de stand',
							icon: 'search',
						},
						{
							value: 'con_staff',
							label: 'De staff',
							description: staffWithAccount === 1 ? '1 persoon' : `${staffWithAccount} mensen`,
							icon: 'users',
						},
						{
							value: 'everyone',
							label: 'Alle leden',
							description: 'Iedereen',
							icon: 'users',
						},
					]}
					url={buildSiteUrl(`/e/?id=${surveyInDialog.survey.id}`)}
					fillModes={surveyInDialog.survey.fill_modes}
					closingDay={CLOSING_DAY_FORMAT.format(new Date(`${surveyInDialog.survey.closes_on}T12:00:00`))}
					open
					onOpenChange={(isOpen) => {
						if (!isOpen) {
							setSurveyInDialog(undefined);
						}
					}}
					onSend={handleSend}
				/>
			)}
		</Columns>
	);
};

export default AfterCon;
