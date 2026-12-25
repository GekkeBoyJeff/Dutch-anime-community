// The surveys of "Inhoud › Enquêtes": the list, one survey with its pages of questions, and making, changing, sending
// and closing a survey; also what "Nieuwe enquête" opens with on a con's "Na afloop". Whoever has access to "Inhoud"
// reads every survey; edit access makes a survey (RLS on surveys) and changes a draft, and send_survey() and
// close_survey() check it all again. What the answers add up to loads in surveyResults.ts.

import { queryOptions, useQueryClient } from '@tanstack/react-query';
import type { QueryClient } from '@tanstack/react-query';

import { getSupabase } from '@/data/supabase';
import { useAutosave } from '@/data/useAutosave';
import { useSave } from '@/data/useSave';
import { formatPeople } from '@/lib/formatPeople';
import type { RadioGroupOption } from '@/materials/forms/RadioGroup/RadioGroup';
import type { EventRow } from '@/modules/events/data/events';
import { SURVEY_AUDIENCE_LABELS } from '@/modules/surveys/lib/surveyAudiences';
import type { StoredSurveyPage } from '@/modules/surveys/lib/surveyPages';
import type { Enums, Tables, TablesUpdate } from '@/types/database.types';

// Every save about a survey loads the surveys again: the list, the survey, its numbers and a con's survey. Only the
// editor's own saves of the pages do not (useSurveyPagesAutosave).
export const SURVEYS_KEY = ['surveys'];

// The toast for a change the database did not take.
const FAILURE = 'Dat lukte niet. Probeer het opnieuw.';

// A survey as its row and its pages of questions. The database's types know surveys.pages only as JSON; it holds the
// shape of StoredSurveyPage.
export type LoadedSurvey = {
	survey: Tables<'surveys'>;
	pages: StoredSurveyPage[];
};

const toLoadedSurvey = (survey: Tables<'surveys'>): LoadedSurvey => ({
	survey,
	pages: survey.pages as StoredSurveyPage[],
});

const loadSurveys = async (): Promise<LoadedSurvey[]> => {
	const { data } = await getSupabase().from('surveys').select('*').order('created_at', { ascending: false }).throwOnError();

	return data.map(toLoadedSurvey);
};

// Every survey with its pages, newest first, for "Inhoud › Enquêtes" and the surveys "Nieuwe enquête" can copy; the
// surveys after a con are among them.
export const surveysQuery = () => queryOptions({
	queryKey: SURVEYS_KEY,
	queryFn: loadSurveys,
});

// What "Nieuwe enquête" makes: a copy or a blank survey, about a con or about nothing in particular.
type NewSurvey = {
	// The earlier survey it copies. Defaults to none: a blank survey.
	source?: LoadedSurvey;
	// The con it is about, when it is made from that con's "Na afloop". Defaults to none.
	eventId?: number;
};

// The most characters a survey's title has (surveys.title), also in "Instellingen".
export const TITLE_MAX_LENGTH = 120;

// What a copy's title ends in: "Hoe was Animecon? (kopie)".
const COPY_SUFFIX = ' (kopie)';

// Without a source the database starts it with no pages; either way it closes in 14 days (the column's default).
const createSurvey = async ({ source, eventId }: NewSurvey): Promise<number> => {
	const { data } = await getSupabase()
		.from('surveys')
		.insert({
			title: source ? `${source.survey.title.slice(0, TITLE_MAX_LENGTH - COPY_SUFFIX.length)}${COPY_SUFFIX}` : 'Nieuwe enquête',
			pages: source?.pages,
			event_id: eventId,
		})
		.select('id')
		.single()
		.throwOnError();

	return data.id;
};

// Makes a draft from "Nieuwe enquête": a copy of an earlier survey, "<titel> (kopie)" with every page, question,
// follow-up question and rule of it, or a blank "Nieuwe enquête"; from a con's "Na afloop" linked to that con. RLS lets
// only Inhoud with edit access make it, and link it only to a con, which has at most one survey. Returns its id, so
// "Nieuwe enquête" opens it in its editor.
export const useCreateSurvey = () => useSave({
	save: createSurvey,
	failure: FAILURE,
	// A con's survey also shows on its event ("Na afloop").
	refresh: [SURVEYS_KEY, ['events']],
});

// What "Nieuwe enquête" opens with on a con's "Na afloop": every survey to copy, and the one about the latest edition
// of the same convention before this con, chosen already; none when the con has no convention or those editions had no
// survey.
export type NewConSurvey = {
	items: LoadedSurvey[];
	chosenId?: number;
};

// Loaded by the click on "Een enquête?", so the dialog does not change while it is open. The surveys are the list of
// "Inhoud › Enquêtes", from the cache when it is fresh.
export const loadNewConSurvey = async (client: QueryClient, event: EventRow, conventionId: number | null): Promise<NewConSurvey> => {
	const items = await client.query(surveysQuery());

	if (conventionId === null) {
		return { items };
	}

	const { data } = await getSupabase()
		.from('surveys')
		.select('id, events!inner (starts_at, con_editions!inner (convention_id))')
		.eq('events.con_editions.convention_id', conventionId)
		.lt('events.starts_at', event.starts_at)
		.throwOnError();
	const newestFirst = data.toSorted((first, second) => (second.events.starts_at ?? '').localeCompare(first.events.starts_at ?? ''));

	return {
		items,
		chosenId: newestFirst[0]?.id,
	};
};

// RLS hides a draft from whoever has no access to "Inhoud", so it is then null, as a survey that does not exist.
const loadSurvey = async (surveyId: number): Promise<LoadedSurvey | null> => {
	const { data } = await getSupabase().from('surveys').select('*').eq('id', surveyId).maybeSingle().throwOnError();

	return data ? toLoadedSurvey(data) : null;
};

// One survey with its pages of questions in order: a draft for its editor, a sent one for its results; null when it
// does not exist.
export const surveyQuery = (surveyId: number) => queryOptions({
	queryKey: [...SURVEYS_KEY, surveyId],
	queryFn: () => loadSurvey(surveyId),
});

// The same survey for a draft's editor, loaded again each time the editor opens: the editor starts from its pages once,
// so it must not start from an older copy in the cache.
export const surveyEditorQuery = (surveyId: number) => queryOptions({
	...surveyQuery(surveyId),
	refetchOnMount: 'always',
});

// One group that can get the push, as a card: its name ('Alle leden'), the line under it ('Iedereen', the con's name,
// '38 mensen') and its icon, with who it is to the database as its value ('everyone', 'scanned' and so on).
export type SendSurveyAudience = RadioGroupOption & {
	value: Enums<'survey_audience'>;
};

// The groups "Enquête versturen" offers the push to, in the order it shows them: every member first; then for a survey
// about a con (its event id) who was at that con, under the con's name, and the con's staff; for any other survey who
// came to a meetup this year and the staff (stand-staff and up). send_survey() takes the con's groups only for a survey
// about a con. count_staff() gives each staff's size, only to Inhoud with edit access, because the editors may not read
// the members or a con's staff themselves. Loaded by the click on "Versturen", so the dialog does not change while it
// is open.
export const loadSurveyAudiences = async (eventId: number | null): Promise<SendSurveyAudience[]> => {
	const supabase = getSupabase();
	const everyone: SendSurveyAudience = {
		value: 'everyone',
		label: SURVEY_AUDIENCE_LABELS.everyone,
		description: 'Iedereen',
		icon: 'users',
	};

	if (eventId === null) {
		const { data: staffCount } = await supabase.rpc('count_staff').throwOnError();

		return [
			everyone,
			{
				value: 'meetup_visitors',
				label: SURVEY_AUDIENCE_LABELS.meetup_visitors,
				description: 'Dit jaar',
				icon: 'calendar',
			},
			{
				value: 'staff',
				label: SURVEY_AUDIENCE_LABELS.staff,
				description: formatPeople(staffCount),
				icon: 'users',
			},
		];
	}

	const [conResult, staffResult] = await Promise.all([
		supabase.from('events').select('name').eq('id', eventId).single().throwOnError(),
		supabase.rpc('count_staff', { target_event: eventId }).throwOnError(),
	]);

	return [
		everyone,
		{
			value: 'scanned',
			label: SURVEY_AUDIENCE_LABELS.scanned,
			description: conResult.data.name,
			icon: 'calendar',
		},
		{
			value: 'con_staff',
			label: SURVEY_AUDIENCE_LABELS.con_staff,
			description: formatPeople(staffResult.data),
			icon: 'users',
		},
	];
};

// The pages of a draft as its editor changes them, saved as a whole as they are typed (useAutosave); the policy on
// surveys takes them only while the survey is a draft. After a save the surveys count as changed without loading again
// (refetchType 'none'): the open editor's own query of this survey does not load again after every save, and "Inhoud ›
// Enquêtes" loads the list when it opens.
export const useSurveyPagesAutosave = (surveyId: number, pages: StoredSurveyPage[]) => {
	const queryClient = useQueryClient();

	return useAutosave(pages, async (toSave) => {
		await getSupabase().from('surveys').update({ pages: toSave }).eq('id', surveyId).throwOnError();
		queryClient.invalidateQueries({
			queryKey: surveysQuery().queryKey,
			refetchType: 'none',
		});
	});
};

// Which survey, and its new settings.
type SurveySettingsChange = {
	surveyId: number;
	change: TablesUpdate<'surveys'>;
};

// Saves the title, the ways to fill in and the closing day of a draft: "Instellingen".
export const useSaveSurveySettings = () => useSave({
	save: ({ surveyId, change }: SurveySettingsChange) => getSupabase().from('surveys').update(change).eq('id', surveyId).throwOnError(),
	failure: FAILURE,
	refresh: [SURVEYS_KEY],
});

// Which survey, and who gets the push.
type SurveySending = {
	surveyId: number;
	audience: Enums<'survey_audience'>;
};

// Sends a draft: "Versturen" in its editor, also for the survey after a con. send_survey checks it all again: a
// draft, pages that are right (at least one question, every rule about a question before it), the closing day not
// over, and a con's groups only for a survey about a con; and it keeps the group and how many members got it. The
// survey then shows its results.
export const useSendSurvey = () => useSave({
	save: ({ surveyId, audience }: SurveySending) => getSupabase().rpc('send_survey', {
		target_survey: surveyId,
		audience,
	}).throwOnError(),
	success: 'Verstuurd. Deel de link ook zelf.',
	failure: 'Niet verstuurd. Staat de sluitdatum nog in de toekomst?',
	// A con's survey also shows on its event ("Na afloop").
	refresh: [SURVEYS_KEY, ['events']],
});

// Closes a sent survey before its closing day: "Sluiten". No answers come in after it; the ones given stay.
export const useCloseSurvey = () => useSave({
	save: (surveyId: number) => getSupabase().rpc('close_survey', { target_survey: surveyId }).throwOnError(),
	success: 'De enquête is gesloten.',
	failure: FAILURE,
	refresh: [SURVEYS_KEY, ['events']],
});
