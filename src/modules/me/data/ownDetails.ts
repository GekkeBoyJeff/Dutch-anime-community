// The signed-in member's own row as "Jij › Gegevens" shows and changes it: their name, card and choices. RLS lets a
// member change only their own row and only these columns. Their name on the Thank you wall is switched on "Jij ›
// Supporter" (ownCard.ts).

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
	// The name their card shows: the display name, or the Discord name without one.
	name: string;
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
		name: data.display_name ?? data.discord_name,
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

// What a save sends: whose row, and the fields as the form holds them.
type OwnDetailsSave = {
	memberId: number;
	profile: OwnProfile;
};

// Saves the form to the member's own row. An empty field is stored as nothing (null): the card then shows the Discord
// name, and the database refuses an empty text.
const saveOwnDetails = async ({ memberId, profile }: OwnDetailsSave): Promise<void> => {
	await getSupabase()
		.from('members')
		.update({
			display_name: profile.displayName.trim() || null,
			favourite_anime: profile.favouriteAnime.trim() || null,
			card_photo: profile.cardPhoto,
			shows_in_who_goes: profile.isShownInWhoGoes,
			about: profile.about.trim() || null,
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
