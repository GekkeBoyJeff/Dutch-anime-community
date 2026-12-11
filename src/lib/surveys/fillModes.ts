// What: the ways to fill a survey in, each with its label, what it means and a short word, in the order the fill-in
// page shows them; and the ways of one survey in a few words for its "Instellingen" card.
// Why: the settings of a survey in the dashboard, its fill-in page on the site and its csv offer and name the same ways
// with the same words.
// Use: FILL_MODES.filter((fillMode) => survey.fill_modes.includes(fillMode.value)); describeFillModes(survey.fill_modes)

import type { Enums } from '@/types/database.types';

export const FILL_MODES: {
	value: Enums<'survey_fill_mode'>;
	label: string;
	description: string;
	// The way in one or two words, in a sentence ("Anoniem of ingelogd") and, with a capital, in the csv.
	word: string;
}[] = [
	{
		value: 'anonymous',
		label: 'Helemaal anoniem',
		description: 'Niemand ziet wie je bent, ook de redactie niet',
		word: 'anoniem',
	},
	{
		value: 'discord_name',
		label: 'Met je Discord-naam',
		description: 'Je antwoorden staan op die naam',
		word: 'Discord-naam',
	},
	{
		value: 'account',
		label: 'Inloggen',
		description: 'Je kunt je antwoorden later aanpassen of weghalen',
		word: 'ingelogd',
	},
];

// "a, b of c".
const OR_LIST_FORMAT = new Intl.ListFormat('nl-NL', { type: 'disjunction' });

// The ways as the "Instellingen" card writes them: "Anoniem, Discord-naam of ingelogd".
export const describeFillModes = (fillModes: Enums<'survey_fill_mode'>[]): string => {
	const words = FILL_MODES.filter((fillMode) => fillModes.includes(fillMode.value)).map((fillMode) => fillMode.word);
	const sentence = OR_LIST_FORMAT.format(words);

	return sentence.charAt(0).toUpperCase() + sentence.slice(1);
};
