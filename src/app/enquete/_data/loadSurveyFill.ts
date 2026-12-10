// What the survey page loads: the survey and its questions, and for a signed-in member whether they answered and their
// own linked answers. RLS gives a visitor only a sent survey; the editor of a draft also sees it, as a preview.

import { getSupabase } from '@/data/supabase';
import type { Enums, Tables } from '@/types/database.types';

import type { QuestionAnswer } from '../_parts/QuestionStep';

// The columns a visitor may read of a survey: the fill-in page needs no more.
type PublicSurvey = {
	id: number;
	title: string;
	status: Enums<'survey_status'>;
	fill_modes: Enums<'survey_fill_mode'>[];
	closes_on: string;
};

// The signed-in member, when there is one: who they are and the Discord name to start the field with.
type SignedInMember = {
	id: number;
	discordHandle: string | null;
	name: string;
};

export type SurveyFillData = {
	survey: PublicSurvey;
	questions: Tables<'survey_questions'>[];
	member?: SignedInMember;
	// Whether this member already took part, whichever way.
	hasAnswered: boolean;
	// The member's own linked answers (account mode), to change or remove; empty when there are none.
	ownAnswers: Map<number, QuestionAnswer>;
};

// A stored answer back in the shape the page keeps (see QuestionAnswer).
const buildAnswer = (question: Tables<'survey_questions'>, stored: Tables<'survey_answers'>): QuestionAnswer => {
	if (stored.choices) {
		return question.kind === 'single' ? stored.choices[0] ?? 0 : stored.choices;
	}

	return stored.rating ?? stored.text_answer ?? '';
};

// Everything the page needs: the survey and its questions, and for a signed-in member whether they answered and their
// own linked answers. RLS gives a visitor only a sent survey; the editor of a draft also sees it, as a preview.
export const loadFill = async (surveyId: number): Promise<SurveyFillData | undefined> => {
	const supabase = getSupabase();
	const [survey, questions, session] = await Promise.all([
		supabase.from('surveys').select('id, title, status, fill_modes, closes_on').eq('id', surveyId).maybeSingle().throwOnError(),
		supabase.from('survey_questions').select('*').eq('survey_id', surveyId).order('position').order('id').throwOnError(),
		supabase.auth.getSession(),
	]);

	if (!survey.data) {
		return undefined;
	}

	const loaded: SurveyFillData = {
		survey: survey.data,
		questions: questions.data,
		hasAnswered: false,
		ownAnswers: new Map(),
	};
	const userId = session.data.session?.user.id;

	if (!userId) {
		return loaded;
	}

	const member = await supabase
		.from('members')
		.select('id, discord_handle, discord_name')
		.eq('auth_user_id', userId)
		.maybeSingle()
		.throwOnError();

	if (!member.data) {
		return loaded;
	}

	loaded.member = {
		id: member.data.id,
		discordHandle: member.data.discord_handle,
		name: member.data.discord_name,
	};

	const [participation, ownResponse] = await Promise.all([
		supabase.from('survey_participants').select('survey_id').eq('survey_id', surveyId).maybeSingle().throwOnError(),
		supabase.from('survey_responses').select('id').eq('survey_id', surveyId).eq('member_id', member.data.id).maybeSingle().throwOnError(),
	]);

	loaded.hasAnswered = participation.data !== null;

	if (ownResponse.data) {
		const stored = await supabase.from('survey_answers').select('*').eq('response_id', ownResponse.data.id).throwOnError();

		for (const answer of stored.data) {
			const question = questions.data.find((each) => each.id === answer.question_id);

			if (question) {
				loaded.ownAnswers.set(question.id, buildAnswer(question, answer));
			}
		}
	}

	return loaded;
};
