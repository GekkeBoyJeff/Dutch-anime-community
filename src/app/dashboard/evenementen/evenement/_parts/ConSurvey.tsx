'use client';

// 'use client' makes this component also run in the browser: it loads the survey's numbers there, with the member's
// session.

import { useQuery } from '@tanstack/react-query';

import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import type { TagProps } from '@/materials/basics/Tag/Tag';
import Card from '@/materials/components/Card/Card';
import AnswerBars, { calculatePercent } from '@/materials/dashboard/AnswerBars/AnswerBars';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import NumberTile from '@/materials/dashboard/NumberTile/NumberTile';
import Quote from '@/materials/dashboard/Quote/Quote';

import { conSurveyQuery } from '../_data/loadConSurvey';
import type { SurveyQuestion } from '../_data/loadConSurvey';

// The survey after a con, on the con's own "Enquête" page: first the numbers (how many answered of who was scanned, and
// the share of the first answer of the first choice questions, such as "Vond je de stand leuk?"), then the bars and the
// first open answers. The same survey is under "Inhoud" too, with "Wie" and "Exporteren" for the editors. It is a page
// of its own inside the con, with the survey's own header, which the event page shows instead of itself.

type ConSurveyProps = {
	// The con the survey is about.
	eventId: number;
	// The con's name, the step back in the breadcrumb. Defaults to none: no step back.
	eventName?: string;
	// The address of the con's page, where the breadcrumb leads.
	conUrl: string;
};

// How many single-choice questions get a NumberTile, with the share of their first choice.
const CHOICE_TILES = 2;

const NUMBER_FORMAT = new Intl.NumberFormat('nl-NL');

const CLOSING_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	weekday: 'long',
	day: 'numeric',
	month: 'long',
});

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

const ConSurvey = ({
	eventId,
	eventName,
	conUrl,
}: ConSurveyProps) => {
	const conSurvey = useQuery(conSurveyQuery(eventId));
	const loaded = conSurvey.data ?? undefined;

	return (
		<DashboardPage
			currentPath={`${conUrl}&deel=enquete`}
			title={loaded ? loaded.survey.title : 'Enquête'}
			parent={eventName
				? {
					value: eventName,
					url: conUrl,
				}
				: undefined}
			tag={loaded && buildSurveyTag(loaded.isOpen)}
			facts={loaded && [
				{
					// A date alone would be read as midnight UTC, which is the day before west of UTC; noon in the
					// browser's own time keeps the closing day right everywhere.
					text: `${loaded.isOpen ? 'Sluit' : 'Sloot'} ${CLOSING_FORMAT.format(new Date(`${loaded.survey.closes_on}T12:00:00`))} 23:59`,
					icon: 'clock',
				},
			]}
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
			{({ survey, questions, results, firstAnswers, scannedPeople }) => {
				const findQuestionCounts = (question: SurveyQuestion) => results.questions.find((each) => each.id === question.id);
				const tileQuestions = questions.filter((question) => question.kind === 'single').slice(0, CHOICE_TILES);
				const cardQuestions = questions.filter((question) => !tileQuestions.includes(question));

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
								value={NUMBER_FORMAT.format(results.responses)}
								context={`van ${NUMBER_FORMAT.format(scannedPeople)} die gescand werden`}
							/>
						</Column>
						{tileQuestions.map((question) => {
							const counts = findQuestionCounts(question);
							const answered = counts?.answered ?? 0;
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
										value={calculatePercent(counts?.counts[0] ?? 0, answered)}
										context={second ? `${calculatePercent(counts?.counts[1] ?? 0, answered)} ${second.toLowerCase()}` : undefined}
									/>
								</Column>
							);
						})}

						{cardQuestions.map((question) => {
							const counts = findQuestionCounts(question);
							const answers = firstAnswers.get(question.id) ?? [];
							const answersLink = question.kind === 'open' && counts && counts.answered > 0
								? {
									value: `Alle ${NUMBER_FORMAT.format(counts.answered)}`,
									url: `/dashboard/inhoud/enquetes/enquete/antwoorden/?id=${survey.id}&vraag=${question.id}`,
								}
								: undefined;

							return (
								<Column
									key={question.id}
									span={{
										default: 12,
										desktop: question.kind === 'open' ? 5 : 7,
									}}
								>
									<Card
										variant="outline"
										title={question.title}
										link={answersLink}
									>
										{question.kind === 'open' && answers.length === 0 && <p className="body is-small">Nog geen antwoorden.</p>}
										{question.kind === 'open' && answers.map((text, place) => (
											<Quote
												key={place}
												text={text}
											/>
										))}
										{question.kind !== 'open' && (
											<AnswerBars
												total={counts?.answered ?? 0}
												items={(question.kind === 'rating' ? ['1', '2', '3', '4', '5'] : question.items).map((label, place) => ({
													label,
													count: counts?.counts[place] ?? 0,
												}))}
											/>
										)}
									</Card>
								</Column>
							);
						})}
					</Columns>
				);
			}}
		</DashboardPage>
	);
};

export default ConSurvey;
