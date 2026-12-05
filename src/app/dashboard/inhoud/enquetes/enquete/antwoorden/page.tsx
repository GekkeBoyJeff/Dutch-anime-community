'use client';

// 'use client' makes this page also run in the browser: it loads the answers there, with the member's session.

import { usePathname, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { getSupabase } from '@/lib/supabase';
import Button from '@/materials/basics/Button/Button';
import Card from '@/materials/components/Card/Card';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import InlineError from '@/materials/components/InlineError/InlineError';
import DashboardHeader from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import Quote from '@/materials/dashboard/Quote/Quote';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import TextInput from '@/materials/forms/TextInput/TextInput';
import type { Database } from '@/types/database.types';

import type { SurveyNumbers } from '../ExportDialog';
import ExportDialog from '../ExportDialog';

import '../../../inhoud.scss';
import '../../enquetes.scss';
import './antwoorden.scss';

// Every answer to one open question of a survey, at /dashboard/inhoud/enquetes/enquete/antwoorden/?id=…&vraag=…, where
// "Alle 88" under its first answers leads: eight at a time, with a search and the filter "Met een idee".

type Survey = Database['public']['Tables']['surveys']['Row'];
type SurveyQuestion = Database['public']['Tables']['survey_questions']['Row'];

type SurveyAnswersData = {
	survey: Survey;
	questions: SurveyQuestion[];
	numbers: SurveyNumbers;
	// How many answers to the question are more than a plain no ("Met een idee").
	ideaCount: number;
};

// "Alles" shows every answer; "Met een idee" leaves out the answers that only say no.
type AnswerFilter = 'all' | 'idea';

// How many answers show at a time; "Meer laden" adds as many.
const ANSWERS_PER_PAGE = 8;

// How long after the last keystroke the search runs.
const SEARCH_DELAY = 300;

// A count with a dot per thousand: "1.204".
const NUMBER_FORMAT = new Intl.NumberFormat('nl-NL');

// An answer that says no more than "nee", "geen idee" or "-", in any case and with any punctuation around it. It is a
// regular expression because the database does the filtering (PostgREST's imatch), so "Meer laden" and the count
// agree.
const NO_IDEA = '^[^[:alnum:]]*(nee|nope|geen( idee)?|niks|niets|nvt|n\\.v\\.t|weet (ik )?niet)?[^[:alnum:]]*$';

// Loads the survey with its questions and numbers, and how many answers to the question have an idea; survey_results
// refuses whoever may not read the answers.
const loadSurvey = async (surveyId: number, questionId: number): Promise<SurveyAnswersData> => {
	const supabase = getSupabase();
	const [survey, questions, numbers, ideas] = await Promise.all([
		supabase.from('surveys').select('*').eq('id', surveyId).single(),
		supabase.from('survey_questions').select('*').eq('survey_id', surveyId).order('position').order('id'),
		supabase.rpc('survey_results', { target_survey: surveyId }),
		supabase
			.from('survey_answers')
			.select('question_id', {
				count: 'exact',
				head: true,
			})
			.eq('question_id', questionId)
			.not('text_answer', 'is', null)
			.not('text_answer', 'imatch', NO_IDEA),
	]);

	if (survey.error) {
		throw survey.error;
	}

	if (questions.error) {
		throw questions.error;
	}

	if (numbers.error) {
		throw numbers.error;
	}

	if (ideas.error) {
		throw ideas.error;
	}

	return {
		survey: survey.data,
		questions: questions.data,
		numbers: numbers.data as SurveyNumbers,
		ideaCount: ideas.count ?? 0,
	};
};

// The answers show without names, also those given with one ("· anoniem"); who answered is on the "Wie" tab.
const OpenAnswers = () => {
	const pathname = usePathname();
	const searchParams = useSearchParams();
	const { modules, ownModule } = useDashboard();
	const surveyId = Number(searchParams.get('id'));
	const questionId = Number(searchParams.get('vraag'));
	const [loaded, setLoaded] = useState<SurveyAnswersData>();
	const [answers, setAnswers] = useState<string[]>([]);
	const [matchCount, setMatchCount] = useState(0);
	const [search, setSearch] = useState('');
	const [filter, setFilter] = useState<AnswerFilter>('all');
	const [hasFailed, setHasFailed] = useState(false);
	const [isExporting, setIsExporting] = useState(false);

	useEffect(() => {
		loadSurvey(surveyId, questionId)
			.then(setLoaded)
			.catch(() => setHasFailed(true));
	}, [surveyId, questionId]);

	// Loads one page of answers from `from` on, matching the filter and the search; the count says how many match in
	// total. useCallback keeps it the same function between renders, so the effect below runs again only when the
	// question, the search or the filter changes.
	const loadAnswers = useCallback(async (from: number, searchText: string, answerFilter: AnswerFilter) => {
		let query = getSupabase()
			.from('survey_answers')
			.select('text_answer', { count: 'exact' })
			.eq('question_id', questionId)
			.not('text_answer', 'is', null);

		if (answerFilter === 'idea') {
			query = query.not('text_answer', 'imatch', NO_IDEA);
		}

		if (searchText.trim() !== '') {
			// % and _ are wildcards in ilike; escaped, a typed % searches for a percent sign.
			query = query.ilike('text_answer', `%${searchText.trim().replace(/[\\%_]/g, '\\$&')}%`);
		}

		const { data, count, error } = await query
			.order('response_id')
			.range(from, from + ANSWERS_PER_PAGE - 1);

		if (error) {
			setHasFailed(true);
			return;
		}

		const texts = data.map((answer) => answer.text_answer ?? '');

		setAnswers((previous) => (from === 0 ? texts : [...previous, ...texts]));
		setMatchCount(count ?? 0);
	}, [questionId]);

	// A new search or filter starts again at the first page, a moment after the last keystroke.
	useEffect(() => {
		const timer = setTimeout(() => loadAnswers(0, search, filter), SEARCH_DELAY);

		return () => clearTimeout(timer);
	}, [loadAnswers, search, filter]);

	const question = loaded?.questions.find((each) => each.id === questionId);
	const answered = loaded?.numbers.questions.find((each) => each.id === questionId)?.answered ?? 0;

	return (
		<>
			<DashboardHeader
				modules={modules}
				ownModule={ownModule}
				currentPath={`${pathname}?id=${surveyId}&vraag=${questionId}`}
				title={question?.title ?? 'Antwoorden'}
				parent={loaded
					? {
						value: loaded.survey.title,
						url: `/dashboard/inhoud/enquetes/enquete/?id=${surveyId}`,
					}
					: undefined}
				facts={loaded ? [{ text: `${NUMBER_FORMAT.format(answered)} antwoorden · anoniem` }] : []}
				actions={[
					{
						value: 'Exporteren',
						variant: 'outline',
						icon: 'download',
						iconPosition: 'end',
						disabled: !loaded,
						onClick: () => setIsExporting(true),
					},
				]}
			/>

			{hasFailed && (
				<InlineError
					text="De antwoorden zijn niet geladen."
					onRetry={() => {
						setHasFailed(false);
						loadAnswers(0, search, filter);
					}}
				/>
			)}

			{!hasFailed && (
				<>
					<div className="content-filters">
						<SegmentedControl
							items={[
								{
									value: 'all',
									label: 'Alles',
									count: loaded ? answered : undefined,
								},
								{
									value: 'idea',
									label: 'Met een idee',
									count: loaded?.ideaCount,
								},
							]}
							value={filter}
							ariaLabel="Welke antwoorden"
							onValueChange={setFilter}
						/>
						<TextInput
							size="small"
							icon="search"
							placeholder="Zoek in de antwoorden"
							aria-label="Zoek in de antwoorden"
							value={search}
							onChange={(change) => setSearch(change.target.value)}
						/>
					</div>

					{answers.length === 0 && (
						<EmptyState
							icon="search"
							text={search.trim() === '' ? 'Nog geen antwoorden.' : 'Geen antwoord met deze woorden.'}
						/>
					)}

					{answers.length > 0 && (
						<Card
							variant="outline"
							className="survey-answers"
						>
							<div className="survey-results-quotes">
								{answers.map((text, place) => (
									<Quote
										key={place}
										text={text}
									/>
								))}
							</div>
							<div className="survey-answers-foot">
								<span className="body is-small">{`${answers.length} van ${NUMBER_FORMAT.format(matchCount)}`}</span>
								{answers.length < matchCount && (
									<Button
										variant="outline"
										size="small"
										value="Meer laden"
										onClick={() => loadAnswers(answers.length, search, filter)}
									/>
								)}
							</div>
						</Card>
					)}
				</>
			)}

			{loaded && (
				<ExportDialog
					survey={loaded.survey}
					questions={loaded.questions}
					numbers={loaded.numbers}
					open={isExporting}
					onOpenChange={setIsExporting}
				/>
			)}
		</>
	);
};

// useSearchParams needs a <Suspense> boundary in a static export: the page is built without an address, and reads ?id=
// and ?vraag= only in the browser.
const OpenAnswersPage = () => {
	return (
		<div className="antwoorden">
			<Suspense>
				<OpenAnswers />
			</Suspense>
		</div>
	);
};

export default OpenAnswersPage;
