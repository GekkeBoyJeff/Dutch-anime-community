'use client';

// 'use client' makes this page also run in the browser: it loads the survey there, with the member's session.

import { usePathname, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { hasEditAccess } from '@/lib/dashboardModules';
import { getSupabase } from '@/lib/supabase';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import InlineError from '@/materials/components/InlineError/InlineError';
import DashboardHeader from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import type { Database } from '@/types/database.types';

import SurveyEditor from './_parts/SurveyEditor';
import type { ResultsPart } from './_parts/SurveyResults';
import SurveyResults from './_parts/SurveyResults';

import '../../content.scss';
import './survey.scss';

// One survey under "Inhoud › Enquêtes", at /dashboard/inhoud/enquetes/enquete/?id=…: a draft opens in its editor, a
// sent survey at its results.

type Survey = Database['public']['Tables']['surveys']['Row'];
type SurveyQuestion = Database['public']['Tables']['survey_questions']['Row'];

type PageState =
	| { status: 'loading' }
	| { status: 'missing' }
	| { status: 'failed' }
	| { status: 'ready'; survey: Survey; questions: SurveyQuestion[] };

// The tabs of a sent survey, as ?deel= names them.
const RESULTS_PARTS: ResultsPart[] = ['resultaten', 'vragen', 'wie'];

// Loads the survey and its questions in order. RLS hides a draft from whoever has no access to "Inhoud", so it is
// then "missing".
const loadSurvey = async (surveyId: number) => {
	const supabase = getSupabase();
	const [survey, questions] = await Promise.all([
		supabase.from('surveys').select('*').eq('id', surveyId).maybeSingle(),
		supabase.from('survey_questions').select('*').eq('survey_id', surveyId).order('position').order('id'),
	]);

	if (survey.error) {
		throw survey.error;
	}

	if (questions.error) {
		throw questions.error;
	}

	if (!survey.data) {
		return undefined;
	}

	return {
		survey: survey.data,
		questions: questions.data,
	};
};

// Which survey comes from ?id= and which tab from ?deel=, read in the browser, because the static export has no page
// per survey.
const SurveyPage = () => {
	const pathname = usePathname();
	const searchParams = useSearchParams();
	const { modules, ownModule } = useDashboard();
	const surveyId = Number(searchParams.get('id'));
	const part = RESULTS_PARTS.find((name) => name === searchParams.get('deel')) ?? 'resultaten';
	const canEdit = hasEditAccess(modules, '/dashboard/inhoud/');
	const [state, setState] = useState<PageState>({ status: 'loading' });

	const showSurvey = useCallback(() => {
		loadSurvey(surveyId)
			.then((loaded) => setState(loaded
				? {
					status: 'ready',
					...loaded,
				}
				: { status: 'missing' }))
			.catch(() => setState({ status: 'failed' }));
	}, [surveyId]);

	useEffect(() => {
		showSurvey();
	}, [showSurvey]);

	if (state.status === 'loading') {
		return null;
	}

	if (state.status !== 'ready') {
		return (
			<>
				<DashboardHeader
					modules={modules}
					ownModule={ownModule}
					currentPath={`${pathname}?id=${surveyId}`}
					title="Enquête"
				/>
				{state.status === 'failed' && (
					<InlineError
						text="De enquête is niet geladen."
						onRetry={showSurvey}
					/>
				)}
				{state.status === 'missing' && (
					<EmptyState
						amelia="peeking"
						text="Deze enquête bestaat niet (meer)."
					/>
				)}
			</>
		);
	}

	if (state.survey.status === 'draft') {
		return (
			<SurveyEditor
				survey={state.survey}
				questions={state.questions}
				canEdit={canEdit}
				onChange={showSurvey}
			/>
		);
	}

	return (
		<SurveyResults
			survey={state.survey}
			questions={state.questions}
			part={part}
			canEdit={canEdit}
			onChange={showSurvey}
		/>
	);
};

// useSearchParams needs a <Suspense> boundary in a static export: the page is built without an address, and reads ?id=
// only in the browser.
const SurveyPageWithSearchParams = () => {
	return (
		<div className="survey">
			<Suspense>
				<SurveyPage />
			</Suspense>
		</div>
	);
};

export default SurveyPageWithSearchParams;
