import { useQuery } from '@tanstack/react-query';

import { conSurveyQuery } from '@/data/surveys/conSurvey';
import { formatDate } from '@/lib/formatDates';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import type { TagProps } from '@/materials/basics/Tag/Tag';
import { calculatePercent } from '@/materials/dashboard/AnswerBars/AnswerBars';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import type { DashboardPageHeader } from '@/materials/dashboard/DashboardPage/DashboardPage';
import NumberTile from '@/materials/dashboard/NumberTile/NumberTile';
import SurveyResultCard from '@/materials/dashboard/surveys/SurveyResultCard/SurveyResultCard';
import type { Tables } from '@/types/database.types';

// The survey after a con, on the con's own "Enquête" page: first the numbers (how many answered of who was scanned, and
// the share of the first answer of the first choice questions, such as "Vond je de stand leuk?"), then the bars and the
// first open answers. The same survey is under "Inhoud" too, with "Wie" and "Exporteren" for the editors. It is a page
// of its own inside the con, with the survey's own header, which the event page shows instead of itself.

type ConSurveyProps = {
	// The con the survey is about.
	eventId: number;
	// The con's name, the step back in the breadcrumb.
	eventName: string;
	// The address of the con's page, where the breadcrumb leads.
	conUrl: string;
};

// How many single-choice questions get a NumberTile, with the share of their first choice.
const CHOICE_TILES = 2;

const NUMBER_FORMAT = new Intl.NumberFormat('nl-NL');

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
	loaded: { survey: Tables<'surveys'>; isOpen: boolean } | undefined,
	eventName: string,
	conUrl: string,
): DashboardPageHeader => {
	const header: DashboardPageHeader = {
		title: 'Enquête',
		parent: {
			value: eventName,
			url: conUrl,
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

const ConSurvey = ({
	eventId,
	eventName,
	conUrl,
}: ConSurveyProps) => {
	const conSurvey = useQuery(conSurveyQuery(eventId));

	return (
		<DashboardPage
			{...getConSurveyHeader(conSurvey.data ?? undefined, eventName, conUrl)}
			query={conSurvey}
			failedText="De enquête is niet geladen."
			missing={{
				text: 'Er is nog geen enquête verstuurd over deze con.',
				action: {
					value: 'Naar Na afloop',
					url: `${conUrl}&deel=na-afloop`,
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
								value={NUMBER_FORMAT.format(numbers.responses)}
								context={`van ${NUMBER_FORMAT.format(scannedPeople)} die gescand werden`}
							/>
						</Column>
						{tileResults.map(({ question, answered, counts }) => {
							const second = question.items[1];

							return (
								<Column
									key={question.id}
									span={{
										default: 12,
										tablet: 4,
									}}
								>
									<NumberTile
										label={question.title}
										value={calculatePercent(counts[0] ?? 0, answered)}
										context={second ? `${calculatePercent(counts[1] ?? 0, answered)} ${second.toLowerCase()}` : undefined}
									/>
								</Column>
							);
						})}

						{cardResults.map((result) => (
							<Column
								key={result.question.id}
								span={{
									default: 12,
									desktop: result.question.kind === 'open' ? 5 : 7,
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
