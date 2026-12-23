// The signed-in member's own row as "Jij › Gegevens" and "Kaart afmaken" show and change it: their name, card and
// choices, and which steps of their card they answered. RLS lets a member change only their own row and only these
// columns. Their name on the Thank you wall is switched on "Jij › Supporter" (ownCard.ts).

import { queryOptions } from '@tanstack/react-query';

import { getSupabase } from '@/data/supabase';
import { useSave } from '@/data/useSave';
import type { Enums } from '@/types/database.types';

// The fields a member may change, as the form holds them.
export type OwnProfile = {
	displayName: string;
	favouriteAnime: string;
	cardPhoto: Enums<'card_photo'>;
	// Whether the site shows their first name and card photo at the events they signed up for.
	isShownInWhoGoes: boolean;
	about: string;
};

export type OwnDetails = {
	// Their name on Discord, which their card shows for as long as they fill in no other.
	discordName: string;
	// Their Discord photo, which they may pick for their card. Undefined without one.
	discordPhotoUrl?: string;
	profile: OwnProfile;
};

const loadOwnDetails = async (ownMemberId: number): Promise<OwnDetails> => {
	const { data } = await getSupabase()
		.from('members')
		.select('discord_name, discord_avatar_url, display_name, favourite_anime, card_photo, shows_in_who_goes, about')
		// Filtered on the member's own id: with access to "Leden" the same select would return every member.
		.eq('id', ownMemberId)
		.single()
		.throwOnError();

	return {
		discordName: data.discord_name,
		discordPhotoUrl: data.discord_avatar_url ?? undefined,
		profile: {
			displayName: data.display_name ?? '',
			favouriteAnime: data.favourite_anime ?? '',
			cardPhoto: data.card_photo,
			isShownInWhoGoes: data.shows_in_who_goes,
			about: data.about ?? '',
		},
	};
};

// The member's own row as the form on "Jij › Gegevens" holds it: their name and the fields they may change.
export const ownDetailsQuery = (ownMemberId: number) => queryOptions({
	queryKey: ['me', 'details'],
	queryFn: () => loadOwnDetails(ownMemberId),
});

// What a save sends: whose row, the fields it changes as the form holds them, and the steps of the card that are
// answered. What is left out stays as it is.
type OwnDetailsSave = {
	memberId: number;
	profile: Partial<OwnProfile>;
	// Defaults to none: the answered steps stay as they are.
	answeredSteps?: Enums<'card_step'>[];
};

// A text as the database keeps it: an empty field is nothing (null), because the card then shows the Discord name and
// the database refuses an empty text. A field that is left out (undefined) is not sent.
const toStoredText = (text?: string): string | null | undefined => (text === undefined ? undefined : text.trim() || null);

const saveOwnDetails = async ({ memberId, profile, answeredSteps }: OwnDetailsSave): Promise<void> => {
	await getSupabase()
		.from('members')
		.update({
			display_name: toStoredText(profile.displayName),
			favourite_anime: toStoredText(profile.favouriteAnime),
			card_photo: profile.cardPhoto,
			shows_in_who_goes: profile.isShownInWhoGoes,
			about: toStoredText(profile.about),
			answered_card_steps: answeredSteps,
		})
		.eq('id', memberId)
		.throwOnError();
};

// Saves the form: "Opslaan" on "Jij › Gegevens". The card on "Jij › Overzicht" shows the same name, anime and photo,
// so everything about the member loads again.
export const useSaveOwnDetails = () => useSave({
	save: saveOwnDetails,
	success: 'Je gegevens zijn opgeslagen.',
	failure: 'Je gegevens zijn niet opgeslagen. Probeer het nog eens.',
	refresh: [['me']],
});

// Saves one step of "Kaart afmaken": what it changed, with the step added to the answered ones. No toast: the next step
// on screen says it worked.
export const useAnswerCardStep = () => useSave({
	save: saveOwnDetails,
	failure: 'Je antwoord is niet opgeslagen. Probeer het nog eens.',
	refresh: [['me']],
});

// Whether the member who just signed in never came to the end of finishing their card, so "Inloggen" opens that first:
// every way through the steps ends with the one about notifications. When this cannot be read, signing in goes on as
// usual, and Start shows what is left.
export const isCardUnfinished = async (authUserId: string): Promise<boolean> => {
	const { data } = await getSupabase()
		.from('members')
		.select('answered_card_steps')
		// Filtered on the account: with access to "Leden" the same select would return every member.
		.eq('auth_user_id', authUserId)
		.maybeSingle();

	return data !== null && !data.answered_card_steps.includes('notifications');
};
