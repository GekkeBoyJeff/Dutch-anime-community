// What: the ways to fill a survey in, each with its label, what it means, a short word and a phrase, in the order the
// fill-in page shows them; the ways of one survey in one sentence, for its "Instellingen" card and for "Enquête
// versturen"; and how one answer was given, with the name it carries, for the results.
// Why: the settings of a survey in the dashboard, the dialog that sends it, its fill-in page on the site, its results
// and its csv offer and name the same ways with the same words.
// Use: FILL_MODES.filter((fillMode) => survey.fill_modes.includes(fillMode.value)); describeFillModes(survey.fill_modes);
// describeFillModes(survey.fill_modes, 'phrase'); describeFillMode(answer.mode, answer.name)

import { formatList } from '@/lib/formatList';
import type { Enums } from '@/types/database.types';

export const FILL_MODES: {
	value: Enums<'survey_fill_mode'>;
	label: string;
	description: string;
	// The way in one or two words, in a sentence ("Anoniem of ingelogd") and, with a capital, in the csv.
	word: string;
	// The way as "Enquête versturen" says it under the link ("Anoniem, met je Discord-naam of na inloggen.").
	phrase: string;
}[] = [
	{
		value: 'anonymous',
		label: 'Helemaal anoniem',
		description: 'Niemand ziet wie je bent, ook de redactie niet',
		word: 'anoniem',
		phrase: 'anoniem',
	},
	{
		value: 'discord_name',
		label: 'Met je Discord-naam',
		description: 'Je antwoorden staan op die naam',
		word: 'Discord-naam',
		phrase: 'met je Discord-naam',
	},
	{
		value: 'account',
		label: 'Inloggen',
		description: 'Je kunt je antwoorden later aanpassen of weghalen',
		word: 'ingelogd',
		phrase: 'na inloggen',
	},
];

// The ways of one survey in one sentence with a capital: with their words as the "Instellingen" card writes them
// ("Anoniem, Discord-naam of ingelogd"), the default, or with their phrases as "Enquête versturen" writes them
// ("Anoniem, met je Discord-naam of na inloggen").
export const describeFillModes = (fillModes: Enums<'survey_fill_mode'>[], wording: 'word' | 'phrase' = 'word'): string => {
	const words = FILL_MODES.filter((fillMode) => fillModes.includes(fillMode.value)).map((fillMode) => fillMode[wording]);
	const sentence = formatList(words, 'or');

	return sentence.charAt(0).toUpperCase() + sentence.slice(1);
};

// How one answer was given, with a capital: "Anoniem", "Discord-naam" or "Ingelogd"; with the name it carries, when
// there is one, the Discord name typed ("some.name") or "Ingelogd · Some Name". Read access gets no names, so only the
// way.
export const describeFillMode = (mode: Enums<'survey_fill_mode'>, name: string | null = null): string => {
	const fillWord = FILL_MODES.find((fillMode) => fillMode.value === mode)?.word ?? mode;
	const word = fillWord.charAt(0).toUpperCase() + fillWord.slice(1);

	if (name === null || mode === 'anonymous') {
		return word;
	}

	return mode === 'discord_name' ? name : `${word} · ${name}`;
};
