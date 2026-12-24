import { buildSurveyAnswersUrl } from '@/lib/urls/buildSurveyUrls';
import type { SurveyQuestionResult } from '@/modules/surveys/components/SurveyResultCard/SurveyResultCard';
import type { SurveyResultPageItem } from '@/modules/surveys/components/SurveyResults/SurveyResults';
import type { SurveyNumbers } from '@/modules/surveys/data/surveys';
import { describeSurveySkip } from '@/modules/surveys/lib/describeSurveyCondition';
import { describeFillMode } from '@/modules/surveys/lib/fillModes';
import { findSurveyProblems } from '@/modules/surveys/lib/findSurveyProblems';
import { numberSurveyQuestions } from '@/modules/surveys/lib/surveyPages';
import type { StoredSurveyPage, SurveyFollowUp, SurveyQuestion } from '@/modules/surveys/lib/surveyPages';
import type { Tables } from '@/types/database.types';

// A question with one choice, as "Wat leden willen" on Start shows the first of the newest survey.
export const CHOICE_QUESTION: SurveyQuestion = {
	key: 'activity',
	kind: 'single',
	title: 'Wat wil je volgend jaar doen?',
	items: ['Spelletjesmiddag', 'Samen naar de bios', 'Karaoke', 'Cosplay-fotoshoot', 'Picknick'],
	isRequired: true,
	followUps: [],
};

// The open question, the last of the survey, which need not be answered, with a yes-or-no follow-up question once it is
// filled in.
export const OPEN_QUESTION: SurveyQuestion = {
	key: 'anything-else',
	kind: 'open',
	title: 'Nog iets kwijt?',
	items: [],
	isRequired: false,
	isLong: true,
	followUps: [
		{
			key: 'may-mail',
			kind: 'yes_no',
			title: 'Mogen we je hierover mailen?',
			isRequired: false,
			items: ['Ja', 'Nee'],
			showWhen: {
				operator: 'filled',
				values: [],
			},
		},
	],
};

// The score on "De stand", with the open follow-up question "Wat kan beter?" for who gave a 1 or a 2.
export const SCORE_QUESTION: SurveyQuestion = {
	key: 'stand-score',
	kind: 'rating',
	title: 'Hoe vond je de stand?',
	isRequired: true,
	items: [],
	scaleMax: 5,
	lowLabel: 'Niks aan',
	highLabel: 'Geweldig',
	followUps: [
		{
			key: 'stand-better',
			kind: 'open',
			title: 'Wat kan beter?',
			isRequired: true,
			items: [],
			isLong: true,
			showWhen: {
				operator: 'is',
				values: [1, 2],
			},
		},
	],
};

// The pages of the survey after a con, as surveys.pages stores them: "Over jou" with a yes-or-no question; "De stand",
// which only those who said Ja see, with a score and more choices, each with a follow-up question; and "Volgend jaar"
// with one choice and its follow-up question, a list of the twelve provinces and the open question.
export const PAGES: StoredSurveyPage[] = [
	{
		key: 'about-you',
		title: 'Over jou',
		questions: [
			{
				key: 'at-stand',
				kind: 'yes_no',
				title: 'Was je bij de stand van DAC?',
				isRequired: true,
				items: ['Ja', 'Nee'],
				followUps: [],
			},
		],
	},
	{
		key: 'the-stand',
		title: 'De stand',
		rule: {
			conditions: [
				{
					questionKey: 'at-stand',
					operator: 'is',
					values: [0],
				},
			],
		},
		questions: [
			SCORE_QUESTION,
			{
				key: 'stand-done',
				kind: 'multiple',
				title: 'Wat heb je gedaan?',
				isRequired: false,
				items: ['De fotobooth', 'Pictionary', 'Merch gekocht'],
				hasOther: true,
				followUps: [
					{
						key: 'stand-done-more',
						kind: 'open',
						title: 'Wat nog meer?',
						isRequired: true,
						items: [],
						isLong: false,
						maxLength: 200,
						showWhen: {
							operator: 'is',
							values: [3],
						},
					},
				],
			},
		],
	},
	{
		key: 'next-year',
		title: 'Volgend jaar',
		questions: [
			{
				key: 'come-again',
				kind: 'single',
				title: 'Kom je volgend jaar weer?',
				isRequired: true,
				items: ['Ja', 'Misschien', 'Nee'],
				followUps: [
					{
						key: 'why-not',
						kind: 'open',
						title: 'Waarom niet?',
						isRequired: false,
						items: [],
						isLong: true,
						showWhen: {
							operator: 'is',
							values: [2],
						},
					},
				],
			},
			{
				key: 'province',
				kind: 'list',
				title: 'Waar woon je?',
				isRequired: false,
				items: [
					'Drenthe',
					'Flevoland',
					'Friesland',
					'Gelderland',
					'Groningen',
					'Limburg',
					'Noord-Brabant',
					'Noord-Holland',
					'Overijssel',
					'Utrecht',
					'Zeeland',
					'Zuid-Holland',
				],
				hasSearch: true,
				followUps: [],
			},
			OPEN_QUESTION,
		],
	},
];

// A sent survey that still takes answers (it closes far ahead), pushed to every member who has the app, as the surveys
// table gives it.
export const SURVEY: Tables<'surveys'> = {
	id: 12,
	title: 'Wat wil je volgend jaar doen?',
	status: 'open',
	closes_on: '2099-01-31',
	fill_modes: ['anonymous', 'discord_name', 'account'],
	pages: PAGES,
	response_count: 214,
	audience: 'everyone',
	audience_count: 1240,
	event_id: null,
	created_at: '2026-11-28T10:00:00Z',
	created_by: 1,
	sent_at: '2026-12-01T18:00:00Z',
	sent_by: 1,
};

// A draft with the same questions, not sent yet.
export const DRAFT_SURVEY: Tables<'surveys'> = {
	...SURVEY,
	id: 13,
	title: 'Hoe was de meetup?',
	status: 'draft',
	fill_modes: ['anonymous'],
	response_count: 0,
	audience: null,
	audience_count: null,
	sent_at: null,
	sent_by: null,
};

// One answer to an open question as survey_open_answers() gives it to edit access: with the name for a Discord name
// and for who logged in, and under a follow-up question the answer above it that opened it.
export type StoryOpenAnswer = {
	text: string;
	opened_by: number | null;
	mode: Tables<'survey_responses'>['mode'];
	name: string | null;
};

export const toAnonymousAnswer = (text: string): StoryOpenAnswer => ({
	text,
	opened_by: null,
	mode: 'anonymous',
	name: null,
});

// Every answer to the open question, in the order of the responses; one says no more than "nee", two carry a name.
export const OPEN_ANSWERS: StoryOpenAnswer[] = [
	{
		text: 'Dank jullie wel, ik heb drie nieuwe vrienden gemaakt bij Pictionary!',
		opened_by: null,
		mode: 'discord_name',
		name: 'second.member',
	},
	toAnonymousAnswer('Kunnen jullie ook iets doen op een andere con?'),
	toAnonymousAnswer('De fotobooth met de lantaarns was zo mooi, mijn foto hangt boven mijn bed.'),
	{
		text: 'Ik wil volgend jaar helpen bij de stand.',
		opened_by: null,
		mode: 'account',
		name: 'Third Member',
	},
	toAnonymousAnswer('Meer meetups in het oosten van het land graag.'),
	toAnonymousAnswer('De mascotte als knuffel verkopen alsjeblieft.'),
	toAnonymousAnswer('Nee'),
	toAnonymousAnswer('Vaker een quiz, die was super.'),
	toAnonymousAnswer('Een plek op de con waar je even rustig kunt zitten.'),
	toAnonymousAnswer('Meer online avonden in de winter.'),
	toAnonymousAnswer('Een tekenwedstrijd met een thema per maand.'),
	toAnonymousAnswer('Een ruilhoek voor manga op de stand.'),
];

// What survey_results() gives (jsonb, one object): how many answered of how many got it, how, the two who answered
// with a name, per page how many saw it (the 62 who said Nee skipped "De stand"), and per question and follow-up
// question how many answered and gave each answer.
export const NUMBERS: SurveyNumbers = {
	responses: 214,
	complete: 197,
	modes: {
		anonymous: 131,
		discord_name: 64,
		account: 19,
	},
	members: 4512,
	audience_count: 1240,
	people: [
		{
			response: 'response-1',
			name: 'Second Member',
			mode: 'discord_name',
		},
		{
			response: 'response-2',
			name: 'Third Member',
			mode: 'account',
		},
	],
	pages: [
		{
			key: 'about-you',
			people: 214,
		},
		{
			key: 'the-stand',
			people: 152,
		},
		{
			key: 'next-year',
			people: 200,
		},
	],
	questions: [
		{
			key: 'at-stand',
			answered: 214,
			counts: [152, 62],
		},
		{
			key: 'stand-score',
			answered: 152,
			counts: [4, 7, 18, 53, 70],
		},
		{
			key: 'stand-better',
			answered: 11,
			counts: [],
		},
		{
			key: 'stand-done',
			answered: 148,
			counts: [103, 82, 47, 18],
		},
		{
			key: 'stand-done-more',
			answered: 18,
			counts: [],
		},
		{
			key: 'come-again',
			answered: 200,
			counts: [128, 52, 20],
		},
		{
			key: 'why-not',
			answered: 14,
			counts: [],
		},
		{
			key: 'province',
			answered: 185,
			counts: [2, 4, 4, 21, 3, 6, 26, 37, 7, 29, 2, 44],
		},
		{
			key: 'anything-else',
			answered: OPEN_ANSWERS.length,
			counts: [],
		},
		{
			key: 'may-mail',
			answered: 12,
			counts: [7, 5],
		},
	],
};

// The pages of the survey after a con (PAGES), after the first question became an open question: "Ja" and "Nee" are
// gone, so the rule of the second page no longer holds.
export const BROKEN_RULE_PAGES: StoredSurveyPage[] = PAGES.with(0, {
	...PAGES[0] as StoredSurveyPage,
	questions: [
		{
			key: 'at-stand',
			kind: 'open',
			title: 'Was je bij de stand van DAC?',
			isRequired: true,
			items: [],
			isLong: true,
			followUps: [],
		},
	],
});

// What no longer holds in those pages: the rule of the second page.
export const BROKEN_RULE_PROBLEMS = findSurveyProblems(BROKEN_RULE_PAGES);

// The draft as the surveys table gives it, with the pages of the survey after a con (PAGES), about a con and open to
// every way of filling in.
export const EDITOR_SURVEY: Tables<'surveys'> = {
	...DRAFT_SURVEY,
	id: 14,
	event_id: 31,
	title: 'Hoe was Dutch Comic Con zomer?',
	fill_modes: ['anonymous', 'discord_name', 'account'],
	closes_on: '2099-11-30',
	pages: PAGES,
};

// Yes or no, on the first page; the second page shows only after Ja.
export const STAND_QUESTION: SurveyQuestion = {
	key: 'stand',
	kind: 'yes_no',
	title: 'Was je bij de stand van DAC?',
	isRequired: true,
	items: ['Ja', 'Nee'],
	followUps: [],
};

// The follow-up question a 1 or a 2 opens under the score.
export const BETTER_QUESTION: SurveyFollowUp = {
	key: 'score-better',
	kind: 'open',
	title: 'Wat kan beter?',
	isRequired: true,
	items: [],
	maxLength: 500,
	showWhen: {
		operator: 'is',
		values: [1, 2],
	},
};

// A score from 1 to 5 with the words at its ends.
export const RATING_QUESTION: SurveyQuestion = {
	key: 'score',
	kind: 'rating',
	title: 'Hoe vond je de stand?',
	isRequired: true,
	items: [],
	scaleMax: 5,
	lowLabel: 'Niks aan',
	highLabel: 'Geweldig',
	followUps: [BETTER_QUESTION],
};

// Several choices with "Iets anders", which opens "Wat nog meer?".
export const DONE_QUESTION: SurveyQuestion = {
	key: 'done',
	kind: 'multiple',
	title: 'Wat heb je gedaan?',
	isRequired: true,
	items: ['De fotobooth', 'Pictionary', 'Merch gekocht'],
	hasOther: true,
	followUps: [
		{
			key: 'done-other',
			kind: 'open',
			title: 'Wat nog meer?',
			isRequired: true,
			items: [],
			maxLength: 200,
			showWhen: {
				operator: 'is',
				values: [3],
			},
		},
	],
};

// One choice; Nee opens "Waarom niet?".
const RETURN_QUESTION: SurveyQuestion = {
	key: 'return',
	kind: 'single',
	title: 'Kom je volgend jaar weer?',
	isRequired: true,
	items: ['Ja', 'Misschien', 'Nee'],
	followUps: [
		{
			key: 'return-why',
			kind: 'open',
			title: 'Waarom niet?',
			isRequired: false,
			items: [],
			maxLength: 500,
			showWhen: {
				operator: 'is',
				values: [2],
			},
		},
	],
};

// A list of the twelve provinces with a search, which need not be answered.
export const PROVINCE_QUESTION: SurveyQuestion = {
	key: 'province',
	kind: 'list',
	title: 'Waar woon je?',
	isRequired: false,
	items: [
		'Drenthe',
		'Flevoland',
		'Friesland',
		'Gelderland',
		'Groningen',
		'Limburg',
		'Noord-Brabant',
		'Noord-Holland',
		'Overijssel',
		'Utrecht',
		'Zeeland',
		'Zuid-Holland',
	],
	hasSearch: true,
	followUps: [],
};

// An open question of several lines, which need not be answered; filled in, it opens a yes or no.
export const REMARK_QUESTION: SurveyQuestion = {
	key: 'remark',
	kind: 'open',
	title: 'Nog iets kwijt?',
	isRequired: false,
	items: [],
	isLong: true,
	maxLength: 2000,
	followUps: [
		{
			key: 'remark-mail',
			kind: 'yes_no',
			title: 'Mogen we je hierover mailen?',
			isRequired: false,
			items: ['Ja, graag', 'Liever niet'],
			showWhen: {
				operator: 'filled',
				values: [],
			},
		},
	],
};

// The page about the stand, which shows only after Ja on the first page; after Nee the member goes on to the last.
export const STAND_PAGE: StoredSurveyPage = {
	key: 'the-stand',
	title: 'De stand',
	rule: {
		conditions: [
			{
				questionKey: 'stand',
				operator: 'is',
				values: [0],
			},
		],
		otherwisePageKey: 'next-year',
	},
	questions: [RATING_QUESTION, DONE_QUESTION],
};

// The last page, about next year.
export const LAST_PAGE: StoredSurveyPage = {
	key: 'next-year',
	title: 'Volgend jaar',
	questions: [RETURN_QUESTION, PROVINCE_QUESTION, REMARK_QUESTION],
};

// The survey's three pages as surveys.pages stores them.
export const SURVEY_PAGES: StoredSurveyPage[] = [
	{
		key: 'about-you',
		title: 'Over jou',
		questions: [STAND_QUESTION],
	},
	STAND_PAGE,
	LAST_PAGE,
];

// The numbers of one question or follow-up question.
const countAnswers = (key: string) => {
	const numbers = NUMBERS.questions.find((entry) => entry.key === key);

	return {
		answered: numbers?.answered ?? 0,
		counts: numbers?.counts ?? [],
	};
};

// The first answers under an open follow-up question, each with the score that opened it, as under "Wat kan beter?".
const FOLLOW_UP_ANSWERS = [
	{
		text: 'Meer plek om te zitten, na een uur lopen wil je even zitten.',
		caption: 'Gaf een 2 · Anoniem',
	},
	{
		text: 'Het was moeilijk te vinden, hang een bord hoger op.',
		caption: 'Gaf een 1 · Anoniem',
	},
];

// A question of the survey as its results show it, the way loadQuestionResults builds it from survey_results() and
// survey_open_answers().
export const toResult = (question: SurveyQuestion): SurveyQuestionResult => {
	const page = PAGES.find((each) => each.questions.includes(question));

	return {
		answersUrl: buildSurveyAnswersUrl(SURVEY.id, question.key),
		number: numberSurveyQuestions(PAGES).get(question.key) ?? 0,
		question,
		shownTo: NUMBERS.pages.find((each) => each.key === page?.key)?.people ?? 0,
		...countAnswers(question.key),
		firstAnswers: question.kind === 'open'
			? OPEN_ANSWERS.slice(0, 6).map((answer) => ({
				text: answer.text,
				caption: describeFillMode(answer.mode, answer.name),
			}))
			: [],
		followUps: question.followUps.map((followUp) => ({
			question: followUp,
			...countAnswers(followUp.key),
			firstAnswers: followUp.kind === 'open' ? FOLLOW_UP_ANSWERS : [],
			answersUrl: buildSurveyAnswersUrl(SURVEY.id, followUp.key),
		})),
		skip: describeSurveySkip(PAGES, question, countAnswers(question.key).counts),
	};
};

// Every page of the survey with how many it showed to and its questions' results, as loadQuestionResults gives them.
export const RESULT_PAGES: SurveyResultPageItem[] = PAGES.map((page, place) => ({
	page,
	place,
	people: NUMBERS.pages.find((each) => each.key === page.key)?.people ?? 0,
	results: page.questions.map(toResult),
}));
