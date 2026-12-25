// What: the six kinds of survey question, each with its name, the line that says what a member gets, its icon, its
// colour, how its choices are written, how many it takes and the settings it has; what a new question or follow-up
// question starts with; and changing a question to another kind.
// Why: "Toevoegen", the kind under an open question, the cards on the canvas and the list on a phone name and treat the
// kinds the same way, and a question keeps only the settings its kind has, as find_survey_problem() checks before a
// survey is sent.
// Use: getQuestionKind(question.kind).label; startQuestion('rating', crypto.randomUUID());
// changeQuestionKind(question, 'rating', 10); buildKindMenuItems((kind) => handleAdd(kind))

import type { IconName } from '@/materials/basics/Icon/Icon';
import type { IconMarkTone } from '@/materials/basics/IconMark/IconMark';
import type { MenuItem } from '@/materials/components/Menu/Menu';
import { DEFAULT_SCALE_MAX, listSurveyAnswers } from '@/modules/surveys/lib/surveyPages';
import type { SurveyAsked, SurveyFollowUp, SurveyQuestion, SurveyQuestionKind, SurveyShowWhen } from '@/modules/surveys/lib/surveyPages';

// A setting a kind of question can have: the field of the stored question it fills (surveyPages.ts).
type SurveyQuestionSetting = 'hasOther' | 'isShuffled' | 'maxChoices' | 'scaleMax' | 'lowLabel' | 'highLabel' | 'hasSearch' | 'isLong' | 'maxLength';

// One kind of question.
export type SurveyQuestionKindDetails = {
	kind: SurveyQuestionKind;
	// Its name: "Eén keuze".
	label: string;
	// What a member gets, under the name in "Toevoegen": "Rondjes, één antwoord".
	line: string;
	icon: IconName;
	// Its colour: yellow for a score, green for an open question and purple for the other kinds. The number before a
	// question and the filter on its answers show the same kind in the same colour.
	tone: IconMarkTone;
	// How its choices are written: a list to add to and take from (one choice, more choices, a list), two words (yes or
	// no), or none (a score, open text).
	choices: 'list' | 'pair' | 'none';
	// How many choices it takes, as the database counts them: 2 to 30 for one or more choices, two for yes or no, 2 to 200
	// for a list, none for a score or open text.
	choiceCount: { min: number; max: number };
	// The settings it has beside its title, its choices and whether it is required.
	settings: SurveyQuestionSetting[];
	// The word for one of its answers, in "Vervolgvraag bij een ander cijfer".
	answerWord: string;
};

// Every kind by its name, so the type check fails for a kind of question without its details here. They stand in the
// order "Toevoegen" lists them.
const KIND_DETAILS: Record<SurveyQuestionKind, SurveyQuestionKindDetails> = {
	single: {
		kind: 'single',
		label: 'Eén keuze',
		line: 'Rondjes, één antwoord',
		icon: 'circle-dot',
		tone: 'purple',
		choices: 'list',
		choiceCount: { min: 2, max: 30 },
		settings: ['hasOther', 'isShuffled'],
		answerWord: 'antwoord',
	},
	multiple: {
		kind: 'multiple',
		label: 'Meer keuzes',
		line: 'Vinkjes, meer antwoorden',
		icon: 'square-check',
		tone: 'purple',
		choices: 'list',
		choiceCount: { min: 2, max: 30 },
		settings: ['hasOther', 'maxChoices'],
		answerWord: 'antwoord',
	},
	yes_no: {
		kind: 'yes_no',
		label: 'Ja of nee',
		line: 'Twee knoppen',
		icon: 'toggle',
		tone: 'purple',
		choices: 'pair',
		choiceCount: { min: 2, max: 2 },
		settings: [],
		answerWord: 'antwoord',
	},
	rating: {
		kind: 'rating',
		label: 'Cijfer',
		line: 'Van 1 tot 5 of 1 tot 10',
		icon: 'star',
		tone: 'yellow',
		choices: 'none',
		choiceCount: { min: 0, max: 0 },
		settings: ['scaleMax', 'lowLabel', 'highLabel'],
		answerWord: 'cijfer',
	},
	list: {
		kind: 'list',
		label: 'Keuzelijst',
		line: 'Een lange lijst, zoals provincies',
		icon: 'list',
		tone: 'purple',
		choices: 'list',
		choiceCount: { min: 2, max: 200 },
		settings: ['hasSearch'],
		answerWord: 'antwoord',
	},
	open: {
		kind: 'open',
		label: 'Open vraag',
		line: 'Een tekstvak, kort of lang',
		icon: 'text-cursor',
		tone: 'green',
		choices: 'none',
		choiceCount: { min: 0, max: 0 },
		settings: ['isLong', 'maxLength'],
		answerWord: 'antwoord',
	},
};

// The kinds in the order "Toevoegen" lists them.
export const QUESTION_KINDS = Object.values(KIND_DETAILS);

// The details of one kind.
export const getQuestionKind = (kind: SurveyQuestionKind): SurveyQuestionKindDetails => KIND_DETAILS[kind];

// The choices and settings a new question of a kind starts with.
type SurveyStartFields = {
	items: string[];
	scaleMax?: 5 | 10;
	isLong?: boolean;
};

// Two choices to type, "Ja" and "Nee", a score from 1 to 5, or a box of several lines.
const getStartFields = (kind: SurveyQuestionKind): SurveyStartFields => {
	if (kind === 'yes_no') {
		return { items: ['Ja', 'Nee'] };
	}

	if (kind === 'rating') {
		return {
			items: [],
			scaleMax: DEFAULT_SCALE_MAX,
		};
	}

	if (kind === 'open') {
		return {
			items: [],
			isLong: true,
		};
	}

	return { items: ['', ''] };
};

// A new question of a kind, required and without a title yet.
export const startQuestion = (kind: SurveyQuestionKind, key: string): SurveyQuestion => ({
	key,
	kind,
	title: '',
	isRequired: true,
	...getStartFields(kind),
	followUps: [],
});

// When a new follow-up question shows: under an open question when it is filled in (or, once one does that, when it is
// left empty); otherwise at the first answer no other follow-up question opens yet.
const getStartShowWhen = (parent: SurveyQuestion): SurveyShowWhen => {
	if (parent.kind === 'open') {
		const isFilledTaken = parent.followUps.some((followUp) => followUp.showWhen.operator === 'filled');

		return {
			operator: isFilledTaken ? 'empty' : 'filled',
			values: [],
		};
	}

	const takenPlaces = parent.followUps.flatMap((followUp) => followUp.showWhen.values);
	const answers = listSurveyAnswers(parent);
	const answer = answers.find((each) => !takenPlaces.includes(each.place)) ?? answers[0];

	return {
		operator: 'is',
		values: answer ? [answer.place] : [],
	};
};

// A new follow-up question under a question: an open question without a title yet, required when it shows.
export const startFollowUp = (parent: SurveyQuestion, key: string): SurveyFollowUp => ({
	key,
	kind: 'open',
	title: '',
	isRequired: true,
	...getStartFields('open'),
	showWhen: getStartShowWhen(parent),
});

// The settings of a question that a kind has; every other one is left out (undefined is not stored).
const keepSettings = (question: SurveyAsked, kind: SurveyQuestionKindDetails) => {
	const has = (setting: SurveyQuestionSetting) => kind.settings.includes(setting);

	return {
		hasOther: has('hasOther') ? question.hasOther : undefined,
		isShuffled: has('isShuffled') ? question.isShuffled : undefined,
		maxChoices: has('maxChoices') ? question.maxChoices : undefined,
		lowLabel: has('lowLabel') ? question.lowLabel : undefined,
		highLabel: has('highLabel') ? question.highLabel : undefined,
		hasSearch: has('hasSearch') ? question.hasSearch : undefined,
		isLong: has('isLong') ? (question.isLong ?? true) : undefined,
		maxLength: has('maxLength') ? question.maxLength : undefined,
	};
};

// Changes the kind of a question or follow-up question. Its choices stay when both kinds have a list of them; otherwise
// it gets the choices a new question of the kind starts with. It keeps only the settings the new kind has, and a score
// gets the scale chosen (1 to 5 or 1 to 10).
export const changeQuestionKind = <Asked extends SurveyAsked>(question: Asked, kind: SurveyQuestionKind, scaleMax: 5 | 10 = DEFAULT_SCALE_MAX): Asked => {
	const from = getQuestionKind(question.kind);
	const to = getQuestionKind(kind);
	const isKeepingChoices = from.choices === 'list' && to.choices === 'list';

	return {
		...question,
		...keepSettings(question, to),
		kind,
		items: isKeepingChoices ? question.items : getStartFields(kind).items,
		scaleMax: kind === 'rating' ? scaleMax : undefined,
	};
};

// The six kinds as the items of a menu that adds a question: each with its icon and the line under its name.
export const buildKindMenuItems = (onPick: (kind: SurveyQuestionKind) => void): MenuItem[] => QUESTION_KINDS.map((each) => ({
	label: each.label,
	icon: each.icon,
	description: each.line,
	onClick: () => onPick(each.kind),
}));
