// Filling in a survey at /enquete/?id=: loading it, sending the answers, and a member changing or removing their own.
// RLS shows a visitor only a sent survey, and whoever has access to "Inhoud" a draft too, as a preview;
// submit_survey_response() takes answers from anyone with the link, delete_my_survey_response() only from a signed-in
// member.

import { queryOptions, useMutation } from '@tanstack/react-query';

import { getSupabase } from '@/data/supabase';
import type { StoredSurveyPage, SurveyAnswer, SurveyAnswers, SurveyQuestion } from '@/lib/surveys/surveyPages';
import type { Enums } from '@/types/database.types';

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
	// Every question of its pages, in order.
	questions: SurveyQuestion[];
	member?: SignedInMember;
	// Whether this member already took part, whichever way.
	hasAnswered: boolean;
	// The member's own linked answers (account mode) by question key, to change or remove; empty when there are none.
	ownAnswers: Map<string, SurveyAnswer>;
};

// The survey and its questions, and for a signed-in member whether they took part and their own linked answers; null
// when RLS shows no such survey.
const loadFill = async (surveyId: number): Promise<SurveyFillData | null> => {
	const supabase = getSupabase();
	const [survey, session] = await Promise.all([
		supabase.from('surveys').select('id, title, status, fill_modes, closes_on, pages').eq('id', surveyId).maybeSingle().throwOnError(),
		supabase.auth.getSession(),
	]);

	if (!survey.data) {
		return null;
	}

	const { pages, ...publicSurvey } = survey.data;
	const loaded: SurveyFillData = {
		survey: publicSurvey,
		questions: (pages as StoredSurveyPage[]).flatMap((page) => page.questions),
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
		supabase.from('survey_responses').select('answers').eq('survey_id', surveyId).eq('member_id', member.data.id).maybeSingle().throwOnError(),
	]);

	loaded.hasAnswered = participation.data !== null;

	if (ownResponse.data) {
		loaded.ownAnswers = new Map(Object.entries(ownResponse.data.answers as SurveyAnswers));
	}

	return loaded;
};

// What /enquete/?id= shows: the survey with its questions and the signed-in member's part in it (loadFill).
export const surveyFillQuery = (surveyId: number) => queryOptions({
	queryKey: ['surveys', 'fill', surveyId],
	queryFn: () => loadFill(surveyId),
	// The questions must not change under someone answering them, so it loads once per opening; "Weghalen" and the
	// retry load it again.
	staleTime: 'static',
	// It holds the signed-in member's own answers, and who is signed in can change before the next opening (signing out
	// in the dashboard), so it is forgotten once the page closes.
	gcTime: 0,
});

// What "Versturen" sends: the survey, how it was filled in, the answers by question key, and the typed Discord name in
// discord_name mode (defaults to none).
type SurveyResponse = {
	surveyId: number;
	mode: Enums<'survey_fill_mode'>;
	answers: SurveyAnswers;
	discordName?: string;
};

// "Versturen", and "Antwoorden aanpassen" in account mode, where the database replaces the member's earlier linked
// answers. The database keeps only the answers to what showed, and refuses a required question left open, too many
// answers from one internet address (PT429) and any other second answer of a member (23505); the page words the refusal
// under the question, because the site shows no toasts.
export const useSubmitSurveyResponse = () => useMutation({
	// Also tried without a network, so sending on a failing connection says so at once instead of waiting.
	networkMode: 'offlineFirst',
	mutationFn: async ({ surveyId, mode, answers, discordName }: SurveyResponse) => {
		await getSupabase().rpc('submit_survey_response', {
			target_survey: surveyId,
			fill_mode: mode,
			answers,
			discord_name: discordName,
		}).throwOnError();
	},
});

// "Weghalen": a signed-in member removes their linked answers (account mode), so they can fill it in again while it is
// open; delete_my_survey_response() refuses anyone who is not signed in. The page says it when it fails and loads the
// survey again when it worked.
export const useRemoveOwnSurveyResponse = () => useMutation({
	// Also tried without a network, so removing on a failing connection says so at once instead of waiting.
	networkMode: 'offlineFirst',
	mutationFn: async (surveyId: number) => {
		await getSupabase().rpc('delete_my_survey_response', {
			target_survey: surveyId,
		}).throwOnError();
	},
});
