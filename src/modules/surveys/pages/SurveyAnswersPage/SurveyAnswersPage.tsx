'use client';

import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { capitalize, uncapitalize } from '@/lib/capitalize';
import { hasEditAccess } from '@/lib/dashboardModules';
import { downloadCsv } from '@/lib/downloadCsv';
import { makeAddressPart } from '@/lib/makeAddressPart';
import { notify } from '@/lib/notify';
import { buildSurveyPageUrl } from '@/lib/urls/buildSurveyUrls';
import type { MetaItem } from '@/materials/basics/Meta/Meta';
import type { HeaderAction } from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import type { DashboardPageHeader } from '@/materials/dashboard/DashboardPage/DashboardPage';
import FilterBar from '@/materials/dashboard/FilterBar/FilterBar';
import SurveyOpenAnswerList from '@/modules/surveys/components/SurveyOpenAnswerList/SurveyOpenAnswerList';
import type { QuestionAnswers, SurveyAnswerSelection, SurveyOpenAnswer } from '@/modules/surveys/data/surveys';
import { ALL_ANSWERS, loadAllOpenAnswers, questionAnswersQuery } from '@/modules/surveys/data/surveys';
import type { SurveyCsvResponse } from '@/modules/surveys/lib/buildSurveyCsv';
import { buildSurveyCsv } from '@/modules/surveys/lib/buildSurveyCsv';
import { describeSurveyCondition, describeSurveyFilters } from '@/modules/surveys/lib/describeSurveyCondition';
import { formatAnswerCount } from '@/modules/surveys/lib/formatAnswerCount';
import { getQuestionKind } from '@/modules/surveys/lib/questionKinds';
import { readSurveyFilters } from '@/modules/surveys/lib/readSurveyFilters';
import type { SurveyCondition } from '@/modules/surveys/lib/surveyPages';
import { getSurveyQuestionTitle, numberSurveyQuestions } from '@/modules/surveys/lib/surveyPages';

// How long after the last keystroke the search runs.
const SEARCH_DELAY = 300;

// What the question is, under its title: the question it hangs under and when it shows ("Vervolgvraag bij Hoe vond je
// de stand?, bij 1 of 2"), or its number and its kind ("Vraag 6 · Open vraag").
const describeQuestion = ({ asked, parent, pages }: QuestionAnswers): MetaItem => {
	if (parent && 'showWhen' in asked) {
		const condition = describeSurveyCondition(parent, asked.showWhen);

		return {
			icon: 'branch',
			text: `Vervolgvraag bij ${getSurveyQuestionTitle(parent)}, ${uncapitalize(condition)}`,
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

	const countText = formatAnswerCount(loaded.answered);
	const filtersText = describeSurveyFilters(loaded.pages, filters);
	const filterFacts: MetaItem[] = filters.length > 0
		? [{
			icon: 'filter',
			text: capitalize(filtersText),
		}]
		: [];

	return {
		title: getSurveyQuestionTitle(loaded.asked),
		parent: {
			value: loaded.survey.title,
			url: buildSurveyPageUrl(surveyId, 'resultaten', filters),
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

// The answers that show as responses for the csv: how each was given, the name (read access gets none), the answer to
// the question it hangs under that opened it, and the answer itself.
const toCsvResponses = ({ asked, parent }: QuestionAnswers, answers: SurveyOpenAnswer[]): SurveyCsvResponse[] => answers.map((answer) => ({
	mode: answer.mode,
	name: answer.name,
	answers: {
		[asked.key]: answer.text,
		...(parent && answer.opened_by !== null ? { [parent.key]: answer.opened_by } : {}),
	},
}));

/**
 * SurveyAnswersPage is every answer to one open question or open follow-up question of a survey, at
 * /dashboard/inhoud/enquetes/enquete/antwoorden/?id=…&vraag=`<the question's key>`, where "Alle 64" on its card of the
 * results leads, with the filters the results had on (&filter=, buildSurveyAnswersUrl): under a follow-up question that
 * several answers open a choice between them, a search, the answers as cards, and "Exporteren" as a csv of what shows.
 * Names show with edit access only: the database gives them to nobody else.
 *
 * Which survey and question come from ?id= and &vraag=, and the filters from &filter=, read in the browser, because
 * the static export has no page per survey. The choice and the search stand outside the list, which loads itself, so
 * they stay on screen while it loads.
 */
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

	// The csv holds what the page shows: the same filters, opening answer and search; with the answer that opened each
	// when the page offers a choice between those.
	const handleExport = async () => {
		const question = loaded.data;

		if (!question) {
			return;
		}

		const columns = question.parent && question.openings.length > 0 ? [question.parent, question.asked] : [question.asked];

		setIsExporting(true);

		try {
			const answers = await loadAllOpenAnswers(surveyId, question.asked.key, selection);

			downloadCsv(buildSurveyCsv(columns, toCsvResponses(question, answers)), `${makeAddressPart(`${question.survey.title} ${question.asked.title}`)}.csv`);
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
