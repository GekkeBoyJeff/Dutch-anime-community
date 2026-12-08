// What: loads the signed-in member's own row as the "Jij › Gegevens" form holds it: their name, the fields they may
// change, and the banner the row points at, as a query.
// Why: the page only shows and edits the form; loading and saving the member's own row live beside it.
// Use: const details = useQuery(ownDetailsQuery(own.id));

import { queryOptions } from '@tanstack/react-query';

import { getCardBannerUrl } from '@/lib/getCardBannerUrl';
import { getSupabase } from '@/lib/supabase';
import type { Database } from '@/types/database.types';

import type { CardBanner } from '../_parts/BannerField';

export type CardPhoto = Database['public']['Enums']['card_photo'];

// The fields a member may change, as the form holds them.
export type OwnProfile = {
	displayName: string;
	favouriteAnime: string;
	cardPhoto: CardPhoto;
	isOnThankYouWall: boolean;
	about: string;
	// The banner of their team card: the one in card-banners, or a file just picked. Defaults to none.
	banner?: CardBanner;
	// Whether their team card shows the banner.
	isBannerShown: boolean;
};

// The member as the page loads them: their name, the fields they may change, and the banner the row points at.
export type OwnDetails = {
	// The name their card shows: the display name, or the Discord name without one.
	name: string;
	profile: OwnProfile;
	// The path of the banner the row points at now, so a save knows which banner it replaces. Null without one.
	savedBannerPath: string | null;
};

// The banner of a path in the public bucket card-banners, as the form shows it; none without a path.
const toCardBanner = (path: string | null): CardBanner | undefined => {
	if (!path) {
		return undefined;
	}

	return {
		path,
		previewUrl: getCardBannerUrl(getSupabase(), path),
	};
};

const loadOwnDetails = async (memberId: number): Promise<OwnDetails> => {
	const { data, error } = await getSupabase()
		.from('members')
		.select('discord_name, display_name, favourite_anime, card_photo, show_on_thank_you_wall, about, card_banner_path, shows_card_banner')
		// Filtered on the member's own id: with access to "Leden" the same select would return every member.
		.eq('id', memberId)
		.single();

	if (error) {
		throw error;
	}

	return {
		name: data.display_name ?? data.discord_name,
		profile: {
			displayName: data.display_name ?? '',
			favouriteAnime: data.favourite_anime ?? '',
			cardPhoto: data.card_photo,
			isOnThankYouWall: data.show_on_thank_you_wall,
			about: data.about ?? '',
			banner: toCardBanner(data.card_banner_path),
			isBannerShown: data.shows_card_banner,
		},
		savedBannerPath: data.card_banner_path,
	};
};

// The details under the key ['me', 'details'], which a save loads again with everything about the member.
export const ownDetailsQuery = (memberId: number) => queryOptions({
	queryKey: ['me', 'details'],
	queryFn: () => loadOwnDetails(memberId),
});
