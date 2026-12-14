'use client';

// SurveyAnswersPage is every answer to one open question or open follow-up question of a survey, at
// /dashboard/inhoud/enquetes/enquete/antwoorden/?id=…&vraag=<the question's key>, where "Alle 64" on its card of the
// results leads, with the filters the results had on (&filter=, buildSurveyAnswersUrl): under a follow-up question that
// several answers open a choice between them, a search, the answers as cards, and "Exporteren" as a csv of what shows.

import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { ALL_ANSWERS, loadAllOpenAnswers, questionAnswersQuery } from '@/data/surveys/surveys';
import type { QuestionAnswers, SurveyAnswerSelection, SurveyOpenAnswer } from '@/data/surveys/surveys';
import { useDashboard } from '@/hooks/useDashboard';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { hasEditAccess } from '@/lib/dashboardModules';
import { downloadCsv } from '@/lib/downloadCsv';
import { makeAddressPart } from '@/lib/makeAddressPart';
import { notify } from '@/lib/notify';
import { buildSurveyPageUrl, readSurveyFilters } from '@/lib/surveys/buildSurveyUrls';
import { describeSurveyCondition, describeSurveyFilters } from '@/lib/surveys/describeSurveyCondition';
import { describeFillMode } from '@/lib/surveys/fillModes';
import { getQuestionKind } from '@/lib/surveys/questionKinds';
import { getSurveyQuestionTitle, listSurveyAnswers, numberSurveyQuestions } from '@/lib/surveys/surveyPages';
import type { SurveyAnswer, SurveyCondition, SurveyQuestion } from '@/lib/surveys/surveyPages';
import type { MetaItem } from '@/materials/basics/Meta/Meta';
import type { HeaderAction } from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import type { DashboardPageHeader } from '@/materials/dashboard/DashboardPage/DashboardPage';
import FilterBar from '@/materials/dashboard/FilterBar/FilterBar';
import SurveyOpenAnswerList from '@/materials/dashboard/surveys/SurveyOpenAnswerList/SurveyOpenAnswerList';

// A count with a dot per thousand: "1.204".
const NUMBER_FORMAT = new Intl.NumberFormat('nl-NL');

// How long after the last keystroke the search runs.
const SEARCH_DELAY = 300;

const describeAnswerCount = (count: number): string => (count === 1 ? '1 antwoord' : `${NUMBER_FORMAT.format(count)} antwoorden`);

// What the question is, under its title: the question it hangs under and when it shows ("Vervolgvraag bij Hoe vond je
// de stand?, bij 1 of 2"), or its number and its kind ("Vraag 6 · Open vraag").
const describeQuestion = ({ asked, parent, pages }: QuestionAnswers): MetaItem => {
	if (parent && 'showWhen' in asked) {
		const condition = describeSurveyCondition(parent, asked.showWhen);

		return {
			icon: 'branch',
			text: `Vervolgvraag bij ${getSurveyQuestionTitle(parent)}, ${condition.charAt(0).toLowerCase()}${condition.slice(1)}`,
		};
	}

	const kind = getQuestionKind(asked.kind);

	return {
		icon: kind.icon,
		text: `Vraag ${numberSurveyQuestions(pages).get(asked.key)} · ${kind.label}`,
	};
};

// The header: "Antwoorden" until the question has loaded, then the question under its survey, what it is, how many
// answered it ("11 antwoorden · verplicht") and who they are while the results' filters are on ("Alleen wie Nee zei op
// vraag 4"); for whoever may export, "Exporteren", which works once the question has loaded.
const getSurveyAnswersHeader = (
	surveyId: number,
	filters: SurveyCondition[],
	loaded: QuestionAnswers | null | undefined,
	canExport: boolean,
	isExporting: boolean,
	onExport: () => void,
): DashboardPageHeader => {
	const exportAction: HeaderAction = {
		value: 'Exporteren',
		variant: 'outline',
		icon: 'download',
		disabled: !loaded,
		isPending: isExporting,
		onClick: onExport,
	};
	const actions = canExport ? [exportAction] : [];

	if (!loaded) {
		return {
			title: 'Antwoorden',
			actions,
		};
	}

	const countText = describeAnswerCount(loaded.answered);
	const filtersText = describeSurveyFilters(loaded.pages, filters);
	const filterFacts: MetaItem[] = filters.length > 0
		? [{
			icon: 'filter',
			text: filtersText.charAt(0).toUpperCase() + filtersText.slice(1),
		}]
		: [];

	return {
		title: getSurveyQuestionTitle(loaded.asked),
		parent: {
			value: loaded.survey.title,
			url: buildSurveyPageUrl(surveyId),
		},
		facts: [
			describeQuestion(loaded),
			{ text: loaded.asked.isRequired ? `${countText} · verplicht` : countText },
			...filterFacts,
		],
		actions,
	};
};

// What "Exporteren" makes of the answers, on the card after the last one: a csv, with the answer that opened each when
// the page offers a choice between them.
const describeExport = ({ parent, openings }: QuestionAnswers): string => {
	if (!parent || openings.length === 0) {
		return 'Exporteren zet ze in een csv.';
	}

	return parent.kind === 'rating' ? 'Exporteren zet ze in een csv, met het cijfer erbij.' : 'Exporteren zet ze in een csv, met de keuze erbij.';
};

// The answer above a follow-up question that opened it, as a cell of the csv: the score, or the words of the choices.
const formatOpeningAnswer = (parent: SurveyQuestion, openedBy: SurveyAnswer | null): string => {
	if (openedBy === null || typeof openedBy === 'string') {
		return '';
	}

	const places = Array.isArray(openedBy) ? openedBy : [openedBy];
	const openingAnswers = listSurveyAnswers(parent).filter((answer) => places.includes(answer.place));

	return openingAnswers.map((answer) => answer.word).join(', ');
};

// The csv of the answers that show, one row each: how it was given, the name (read access gets none), the answer that
// opened it when the page offers a choice between those, and the answer itself.
const buildAnswerRows = ({ asked, parent, openings }: QuestionAnswers, answers: SurveyOpenAnswer[]): string[][] => {
	const openingParent = openings.length > 0 ? parent : undefined;
	const head = ['Ingevuld', 'Naam', ...(openingParent ? [getSurveyQuestionTitle(openingParent)] : []), getSurveyQuestionTitle(asked)];
	const rows = answers.map((answer) => [
		describeFillMode(answer.mode),
		answer.name ?? '',
		...(openingParent ? [formatOpeningAnswer(openingParent, answer.opened_by)] : []),
		answer.text,
	]);

	return [head, ...rows];
};

// Which survey and question come from ?id= and &vraag=, and the filters from &filter=, read in the browser, because
// the static export has no page per survey. The choice and the search stand outside the list, which loads itself, so
// they stay on screen while it loads.
const SurveyAnswersPage = () => {
	const searchParams = useSearchParams();
	const { modules } = useDashboard();
	// Only edit access to "Inhoud" exports: the header shows "Exporteren", and the last card says what it makes.
	const canExport = hasEditAccess(modules, 'content');
	const surveyId = Number(searchParams.get('id'));
	const questionKey = searchParams.get('vraag') ?? '';
	const filters = readSurveyFilters(searchParams);
	const loaded = useQuery(questionAnswersQuery(surveyId, questionKey, filters));
	const [opening, setOpening] = useState(ALL_ANSWERS);
	const [search, setSearch] = useState('');
	const searchedText = useDebouncedValue(search, SEARCH_DELAY);
	const [isExporting, setIsExporting] = useState(false);
	const selection: SurveyAnswerSelection = {
		filters,
		openedBy: opening === ALL_ANSWERS ? null : Number(opening),
		search: searchedText,
	};

	// The csv holds what the page shows: the same filters, opening answer and search.
	const handleExport = async () => {
		const question = loaded.data;

		if (!question) {
			return;
		}

		setIsExporting(true);

		try {
			const answers = await loadAllOpenAnswers(surveyId, question.asked.key, selection);

			downloadCsv(buildAnswerRows(question, answers), `${makeAddressPart(`${question.survey.title} ${question.asked.title}`)}.csv`);
		} catch {
			notify({
				title: 'Exporteren lukte niet. Probeer het opnieuw.',
				type: 'error',
			});
		} finally {
			setIsExporting(false);
		}
	};

	return (
		<DashboardPage
			{...getSurveyAnswersHeader(surveyId, filters, loaded.data, canExport, isExporting, handleExport)}
			query={loaded}
			failedText="De antwoorden zijn niet geladen."
			missing={{ text: 'Deze vraag bestaat niet (meer).' }}
		>
			{(question) => (
				<>
					<FilterBar
						filters={question.openings.length > 0
							? {
								ariaLabel: 'Bij welk antwoord',
								value: opening,
								variant: 'track',
								items: question.openings,
								onValueChange: setOpening,
							}
							: undefined}
						search={{
							value: search,
							placeholder: 'Zoek in de antwoorden',
							ariaLabel: 'Zoek in de antwoorden',
							onValueChange: setSearch,
						}}
					/>
					<SurveyOpenAnswerList
						surveyId={surveyId}
						asked={question.asked}
						parent={question.parent}
						selection={selection}
						endText={canExport ? describeExport(question) : undefined}
					/>
				</>
			)}
		</DashboardPage>
	);
};

export default SurveyAnswersPage;
