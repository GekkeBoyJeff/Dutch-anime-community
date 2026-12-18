// What: how a round of Anime Pictionary ended (RoundAnswer), said the way the screens say it: "Geraden in 0:42" or
// "Niet geraden", in a tag that is green when it was guessed.
// Why: the last screen, the "Publieksscherm" and the saved picture all show how a round ended, and must say it the same
// way.
// Use: formatRoundOutcome(answer.guessedAfterSeconds) in a tag with the tone getRoundOutcomeTone(answer.guessedAfterSeconds).

import type { TagTone } from '@/materials/basics/Tag/Tag';
import { formatRoundTime } from '@/modules/pictionary/lib/savedRound';

// How a round ended, for the last screen, the "Publieksscherm" and the saved picture.
export type RoundAnswer = {
	// The anime it was.
	title: string;
	// The seconds it took to guess, or null when nobody guessed it.
	guessedAfterSeconds: number | null;
	// The event in DAC's stamp, or null for none.
	eventName: string | null;
	// The day, as the stamp shows it: "Zaterdag 21 november 2026".
	day: string;
};

// How a round ended, as the last screen, the "Publieksscherm" and the saved picture say it: "Geraden in 0:42", or
// "Niet geraden" when nobody guessed it.
export const formatRoundOutcome = (guessedAfterSeconds: number | null): string => {
	if (guessedAfterSeconds === null) {
		return 'Niet geraden';
	}

	return `Geraden in ${formatRoundTime(guessedAfterSeconds)}`;
};

// The tone of the tag that says how a round ended: green when it was guessed, plain when it was not.
export const getRoundOutcomeTone = (guessedAfterSeconds: number | null): TagTone => {
	if (guessedAfterSeconds === null) {
		return 'default';
	}

	return 'good';
};
