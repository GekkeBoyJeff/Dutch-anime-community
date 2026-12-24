import { useQuery } from '@tanstack/react-query';

import { calculatePercent, formatPercent, formatShare } from '@/lib/calculatePercent';
import { formatCount } from '@/lib/formatCount';
import { formatDate } from '@/lib/formatDates';
import { buildEventPageUrl } from '@/lib/urls/buildEventUrls';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import type { TagProps } from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import type { DashboardPageHeader } from '@/materials/dashboard/DashboardPage/DashboardPage';
import NumberTile from '@/materials/dashboard/NumberTile/NumberTile';
import SurveyResultCard, { isWideSurveyResult } from '@/modules/surveys/components/SurveyResultCard/SurveyResultCard';
import type { LoadedConSurvey } from '@/modules/surveys/data/conSurvey';
import { conSurveyQuery } from '@/modules/surveys/data/conSurvey';

export type ConSurveyProps = {
	// The con the survey is about; its page is where the breadcrumb leads.
	eventId: number;
	// The con's name, the step back in the breadcrumb.
	eventName: string;
};

// How many single-choice questions get a NumberTile, with the share of their first choice.
const CHOICE_TILES = 2;

// The tag beside the title: whether the survey still takes answers.
const buildSurveyTag = (isOpen: boolean): TagProps => {
	if (isOpen) {
		return {
			value: 'Loopt',
			tone: 'good',
		};
	}

	return {
		value: 'Gesloten',
		tone: 'expired',
	};
};

// The header: "Enquête" under the con until the survey has loaded, then its title, whether it runs, and when it closes.
const getConSurveyHeader = (
	loaded: LoadedConSurvey | undefined,
	eventId: number,
	eventName: string,
): DashboardPageHeader => {
	const header: DashboardPageHeader = {
		title: 'Enquête',
		parent: {
			value: eventName,
			url: buildEventPageUrl(eventId),
		},
	};

	if (!loaded) {
		return header;
	}

	return {
		...header,
		title: loaded.survey.title,
		tag: buildSurveyTag(loaded.isOpen),
		facts: [
			{
				text: `${loaded.isOpen ? 'Sluit' : 'Sloot'} ${formatDate(loaded.survey.closes_on, 'weekdayShortDay')} 23:59`,
				icon: 'clock',
			},
		],
	};
};

/**
 * ConSurvey is the survey after a con, on the con's own "Enquête" page: first the numbers (how many answered of who was
 * scanned, and the share of the first answer of the first choice questions, such as "Vond je de stand leuk?"), then
 * a card per question with its chart or first open answers and its follow-up questions. The same survey is under
 * "Inhoud" too, with "Wie" and "Exporteren" for the editors. It is a page of its own inside the con, with the survey's
 * own header, which the event page shows instead of itself.
 */
const ConSurvey = ({
	eventId,
	eventName,
}: ConSurveyProps) => {
	const conSurvey = useQuery(conSurveyQuery(eventId));

	return (
		<DashboardPage
			{...getConSurveyHeader(conSurvey.data ?? undefined, eventId, eventName)}
			query={conSurvey}
			failedText="De enquête is niet geladen."
			missing={{
				text: 'Er is nog geen enquête verstuurd over deze con.',
				action: {
					value: 'Naar Na afloop',
					url: buildEventPageUrl(eventId, 'na-afloop'),
				},
			}}
		>
			{({ results, numbers, scannedPeople }) => {
				const tileResults = results.filter((result) => result.question.kind === 'single').slice(0, CHOICE_TILES);
				const cardResults = results.filter((result) => !tileResults.includes(result));

				return (
					<Columns>
						<Column
							span={{
								default: 12,
								tablet: 4,
							}}
						>
							<NumberTile
								label="Antwoorden"
								value={numbers.responses}
								context={`van ${formatCount(scannedPeople)} die gescand werden`}
							/>
						</Column>
						{tileResults.map(({ question, answered, counts }) => {
							const second = question.items[1];

							return (
								<Column
									key={question.key}
									span={{
										default: 12,
										tablet: 4,
									}}
								>
									<NumberTile
										label={question.title}
										value={calculatePercent(counts[0] ?? 0, answered)}
										format={formatPercent}
										context={second ? `${formatShare(counts[1] ?? 0, answered)} ${second.toLowerCase()}` : undefined}
									/>
								</Column>
							);
						})}

						<Title
							value="Vragen"
							element="h2"
							// The cards' questions are h3 headings, so the page's outline needs an h2 above them; only a screen
							// reader reads it.
							className="sr-only"
						/>
						{cardResults.map((result) => (
							<Column
								key={result.question.key}
								span={{
									default: 12,
									desktop: isWideSurveyResult(result) ? 12 : 6,
								}}
							>
								<SurveyResultCard result={result} />
							</Column>
						))}
					</Columns>
				);
			}}
		</DashboardPage>
	);
};

export default ConSurvey;
