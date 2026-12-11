// AfterCon is the "Na afloop" tab of a con, for the event team: only what can be counted. The cards scanned (compared
// with the con before), the cards scanned for the first time, what it cost, and per day the scans per hour as a chart,
// for the roster of the next con. Beside it what is left to do: the survey, the open claims and the photos. It loads
// itself, and shows nothing while it loads.

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import type { LoadedAfterCon } from '@/data/events/afterCon';
import { afterConQuery } from '@/data/events/afterCon';
import type { ConventionDay, LoadedConvention } from '@/data/events/convention';
import { loadSurveyToSend, useCreateConSurvey } from '@/data/surveys/conSurvey';
import type { SurveyToSend } from '@/data/surveys/conSurvey';
import { useSendSurvey } from '@/data/surveys/surveys';
import { buildSiteUrl } from '@/lib/buildSiteUrl';
import { classNames } from '@/lib/classNames';
import { MEDIA_URL } from '@/lib/content/buildContentUrls';
import { buildEventPageUrl } from '@/lib/events/buildEventUrls';
import { formatDate, formatWeekday } from '@/lib/formatDates';
import { formatEuros } from '@/lib/formatEuros';
import { notify } from '@/lib/notify';
import { buildSurveyFillUrl } from '@/lib/surveys/buildSurveyUrls';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import VisuallyHidden from '@/materials/basics/VisuallyHidden/VisuallyHidden';
import Card from '@/materials/components/Card/Card';
import ConTaskList from '@/materials/dashboard/events/ConTaskList/ConTaskList';
import type { ConTask } from '@/materials/dashboard/events/ConTaskList/ConTaskList';
import NumberTile from '@/materials/dashboard/NumberTile/NumberTile';
import type { NumberTileChange } from '@/materials/dashboard/NumberTile/NumberTile';
import QueryContent from '@/materials/dashboard/QueryContent/QueryContent';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import SendSurveyDialog from '@/materials/dashboard/surveys/SendSurveyDialog/SendSurveyDialog';
import type { SendSurveyAudience } from '@/materials/dashboard/surveys/SendSurveyDialog/SendSurveyDialog';
import type { Enums } from '@/types/database.types';

export type AfterConProps = {
	// The con with its days.
	convention: LoadedConvention;
	// Whether the viewer may open "Inhoud": the survey's results and the photos for the thank-you post. Without it those
	// rows are not there.
	canOpenContent: boolean;
	// Whether the viewer may make and send a survey: edit access to "Inhoud".
	canEditContent: boolean;
};

const NUMBER_FORMAT = new Intl.NumberFormat('nl-NL');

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

// One hour the stand was open, with the cards scanned in it.
type ScanHour = {
	// The hour of the day (14 for 14:00 – 15:00).
	hour: number;
	// The cards scanned in it.
	scans: number;
};

// Every hour the stand is open on a day, also an hour without scans, so the bars line up with the clock.
const buildScanHours = (day: ConventionDay | undefined, perHour: LoadedAfterCon['perHour']): ScanHour[] => {
	const hours: ScanHour[] = [];

	if (!day) {
		return hours;
	}

	const firstHour = Number(day.opensAt.slice(0, 2));
	const lastHour = Number(day.closesAt.slice(0, 2)) - (day.closesAt.endsWith(':00') ? 1 : 0);

	for (let hour = firstHour; hour <= lastHour; hour += 1) {
		const found = perHour.find((row) => row.day === day.day && row.hour === hour);

		hours.push({
			hour,
			scans: found?.scans ?? 0,
		});
	}

	return hours;
};

// The hour with the most scans; the first hour when none has more.
const findBusiestHour = (hours: ScanHour[]): ScanHour | undefined => {
	let busiest = hours[0];

	for (const hour of hours) {
		if (hour.scans > (busiest?.scans ?? 0)) {
			busiest = hour;
		}
	}

	return busiest;
};

// "+12% op Animecon": the cards scanned compared with the con before, when that con scanned any.
const formatScanChange = (numbers: LoadedAfterCon): NumberTileChange | undefined => {
	if (!numbers.previous || numbers.previous.scanned === 0) {
		return undefined;
	}

	const percent = Math.round(((numbers.scanned - numbers.previous.scanned) / numbers.previous.scanned) * 100);

	return {
		value: `${percent >= 0 ? '+' : ''}${percent}% op ${numbers.previous.name}`,
		tone: percent >= 0 ? 'good' : 'bad',
	};
};

// The rows of "Nog te doen": each a link, or a button that opens the survey dialog. The survey and the photos are only
// for who has access to "Inhoud"; the open claims are for the whole event team, as "Kosten" is.
const buildAfterConTasks = (numbers: LoadedAfterCon, eventId: number, canOpenContent: boolean, canEditContent: boolean, onOpenSurvey: () => void): ConTask[] => {
	const { costs, survey } = numbers;
	const openClaimCount = costs.openClaims.length;
	const remaining: ConTask[] = [];

	if (survey && survey.status !== 'draft' && canOpenContent) {
		const answersWord = survey.response_count === 1 ? 'antwoord' : 'antwoorden';

		remaining.push({
			key: 'survey',
			icon: 'list',
			tone: 'plain',
			title: 'Enquête',
			sub: numbers.isSurveyOpen
				? `Loopt tot ${formatDate(survey.closes_on, 'weekdayShortDay')}`
				: `Gesloten · ${survey.response_count} ${answersWord}`,
			url: buildEventPageUrl(eventId, 'enquete'),
		});
	} else if (canEditContent) {
		remaining.push({
			key: 'new-survey',
			icon: 'list',
			tone: 'plain',
			title: 'Een enquête?',
			sub: 'Niet verplicht · de vaste vragen na een con',
			onClick: onOpenSurvey,
		});
	}

	remaining.push({
		key: 'claims',
		icon: 'file',
		tone: 'plain',
		title: 'Declaraties',
		sub: openClaimCount > 0
			? `${openClaimCount} open bij ${numbers.treasurer ?? 'de penningmeester'}`
			: 'Niets open voor deze con',
		count: openClaimCount || undefined,
		url: buildEventPageUrl(eventId, 'kosten'),
	});

	if (canOpenContent) {
		remaining.push({
			key: 'photos',
			icon: 'image',
			tone: 'plain',
			title: 'Foto\'s',
			sub: 'Voor de bedankpost van de redactie',
			url: MEDIA_URL,
		});
	}

	return remaining;
};

type ScansPerHourCardProps = {
	// The con's days, for the day switch.
	days: ConventionDay[];
	// The cards scanned per hour, over all days.
	perHour: LoadedAfterCon['perHour'];
};

// "Drukste uren": per day of the con the cards scanned per hour as bars, the busiest one darker, with a line saying when
// it was busiest, for the roster of the next con.
const ScansPerHourCard = ({
	days,
	perHour,
}: ScansPerHourCardProps) => {
	const [dayIndex, setDayIndex] = useState(0);
	const day = days[dayIndex];
	const hours = buildScanHours(day, perHour);
	const busiest = findBusiestHour(hours);
	const ticks = calculateAxisSteps(busiest?.scans ?? 0);
	const axisTop = ticks.at(-1) || 1;

	return (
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
			<div className="after-con-chart">
				<div className="after-con-chart-plot">
					{ticks.map((tick) => (
						<span
							key={tick}
							className="after-con-chart-line"
							style={{ insetBlockEnd: `${(tick / axisTop) * 100}%` }}
							aria-hidden="true"
						>
							<span className="body is-caption after-con-chart-label">{tick}</span>
						</span>
					))}
					<ol
						className="after-con-chart-bars"
						aria-label="Gescande kaarten per uur"
					>
						{hours.map((hour) => (
							<li
								key={hour.hour}
								className="after-con-chart-slot"
								title={`${hour.hour}:00 – ${hour.hour + 1}:00 · ${hour.scans} gescand`}
							>
								<span
									className={classNames('after-con-chart-bar', hour === busiest && hour.scans > 0 && 'is-busiest')}
									style={{ blockSize: `${(hour.scans / axisTop) * 100}%` }}
								/>
								<VisuallyHidden value={`${hour.hour}:00, ${hour.scans} gescand`} />
							</li>
						))}
					</ol>
				</div>
				<ol
					className="after-con-chart-hours"
					aria-hidden="true"
				>
					{hours.map((hour) => (
						<li
							key={hour.hour}
							className="body is-caption after-con-chart-hour"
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
	);
};

type AfterConReportProps = {
	// The loaded numbers of the con.
	numbers: LoadedAfterCon;
	// The con's days, for the day switch of the chart.
	days: ConventionDay[];
	// The con, for the rows that lead to its "Kosten" and its "Enquête".
	eventId: number;
	// Whether the viewer may open "Inhoud": the rows "Enquête" and "Foto's".
	canOpenContent: boolean;
	// Whether the viewer may make a survey: the row "Een enquête?".
	canEditContent: boolean;
	// Called by the row "Een enquête?": makes the survey and opens the dialog to send it.
	onOpenSurvey: () => void;
};

// The loaded numbers of a con: the three counts, the busiest hours per day and "Nog te doen".
const AfterConReport = ({
	numbers,
	days,
	eventId,
	canOpenContent,
	canEditContent,
	onOpenSurvey,
}: AfterConReportProps) => {
	const { costs } = numbers;
	const change = formatScanChange(numbers);
	const openClaimCount = costs.openClaims.length;
	const costsContext = [
		costs.costs.length === 1 ? '1 kost' : `${costs.costs.length} kosten`,
		openClaimCount > 0 && `${openClaimCount} ${openClaimCount === 1 ? 'declaratie' : 'declaraties'} open`,
	].filter(Boolean).join(', ');

	return (
		<Columns className="after-con">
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
					value={formatEuros(costs.totalCents)}
					context={costsContext}
				/>
			</Column>

			<Column
				span={{
					default: 12,
					desktop: 7,
				}}
			>
				<ScansPerHourCard
					days={days}
					perHour={numbers.perHour}
				/>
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
					<ConTaskList items={buildAfterConTasks(numbers, eventId, canOpenContent, canEditContent, onOpenSurvey)} />
				</Card>
			</Column>
		</Columns>
	);
};

// Who a con's survey can go to: who was scanned at the stand, the staff (counted by who has an account, since only
// they can get a push), or every member.
const buildConSurveyAudiences = (staffWithAccount: number): SendSurveyAudience[] => [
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
];

const AfterCon = ({
	convention,
	canOpenContent,
	canEditContent,
}: AfterConProps) => {
	const { days, staff } = convention;
	// Only those with an account can get a push, so the staff count for the survey leaves out names without one.
	const staffWithAccount = staff.filter((person) => person.memberId !== undefined).length;
	const afterCon = useQuery(afterConQuery(convention.loaded.event));
	const createSurvey = useCreateConSurvey();
	const sendSurvey = useSendSurvey();
	const [surveyInDialog, setSurveyInDialog] = useState<SurveyToSend>();

	// Makes the survey with the fixed questions (or finds the draft made before) and opens the dialog with it.
	const handleOpenSurvey = () => createSurvey.mutate(convention.loaded.event.id, {
		onSuccess: async (surveyId) => {
			try {
				setSurveyInDialog(await loadSurveyToSend(surveyId));
			} catch {
				notify({
					type: 'error',
					title: 'De enquête is niet geladen. Probeer het opnieuw.',
				});
			}
		},
	});

	const handleSend = (audience: Enums<'survey_audience'>) => {
		if (!surveyInDialog) {
			return;
		}

		sendSurvey.mutate({
			surveyId: surveyInDialog.survey.id,
			audience,
		}, { onSuccess: () => setSurveyInDialog(undefined) });
	};

	return (
		<>
			<QueryContent
				query={afterCon}
				failedText="De cijfers zijn niet geladen."
			>
				{(numbers) => (
					<AfterConReport
						numbers={numbers}
						days={days}
						eventId={convention.loaded.event.id}
						canOpenContent={canOpenContent}
						canEditContent={canEditContent}
						onOpenSurvey={handleOpenSurvey}
					/>
				)}
			</QueryContent>

			{surveyInDialog && (
				<SendSurveyDialog
					title={surveyInDialog.survey.title}
					questionCount={surveyInDialog.questionCount}
					questionsNote="de vaste vragen na een con"
					items={buildConSurveyAudiences(staffWithAccount)}
					url={buildSiteUrl(buildSurveyFillUrl(surveyInDialog.survey.id))}
					fillModes={surveyInDialog.survey.fill_modes}
					closingDay={formatDate(surveyInDialog.survey.closes_on, 'weekdayShortDay')}
					open
					isPending={sendSurvey.isPending}
					onClose={() => setSurveyInDialog(undefined)}
					onSend={handleSend}
				/>
			)}
		</>
	);
};

export default AfterCon;
