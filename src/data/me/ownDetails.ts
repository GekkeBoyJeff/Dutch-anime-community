// The signed-in member's own row as "Jij › Gegevens" shows and changes it: their name, card, banner and choices. RLS
// lets a member change only their own row and only these columns; a banner goes into their own folder of the bucket
// card-banners, the only one its policy lets them write. Their name goes on the Thank you wall only when they gave:
// the database refuses switching it on otherwise, and my_support() says whether they may.

import { queryOptions } from '@tanstack/react-query';

import { CARD_BANNER_BUCKET, getCardBannerUrl } from '@/data/members/cardBanners';
import { getSupabase } from '@/data/supabase';
import { removeImage, storePickedImage } from '@/data/uploadImage';
import type { PickedImage } from '@/data/uploadImage';
import { useSave } from '@/data/useSave';
import type { Enums } from '@/types/database.types';

// The fields a member may change, as the form holds them.
export type OwnProfile = {
	displayName: string;
	favouriteAnime: string;
	cardPhoto: Enums<'card_photo'>;
	isOnThankYouWall: boolean;
	// Whether the site shows their first name and card photo at the events they signed up for.
	isShownInWhoGoes: boolean;
	about: string;
	// The banner of their team card: the one in card-banners, or a file just picked. Defaults to none.
	banner?: PickedImage;
	// Whether their team card shows the banner.
	isBannerShown: boolean;
};

export type OwnDetails = {
	// The name their card shows: the display name, or the Discord name without one.
	name: string;
	profile: OwnProfile;
	// Whether they may switch their name on for the Thank you wall: only who gave on Ko-fi.
	canBeOnThankYouWall: boolean;
	// The path of the banner the row points at now, so a save knows which banner it replaces. Null without one.
	savedBannerPath: string | null;
};

// The banner of a path in the public bucket card-banners, as the form shows it; none without a path.
const toCardBanner = (path: string | null): PickedImage | undefined => {
	if (!path) {
		return undefined;
	}

	return {
		path,
		previewUrl: getCardBannerUrl(path),
	};
};

const loadOwnDetails = async (memberId: number): Promise<OwnDetails> => {
	const supabase = getSupabase();
	const [{ data }, { data: support }] = await Promise.all([
		supabase
			.from('members')
			.select('discord_name, display_name, favourite_anime, card_photo, show_on_thank_you_wall, shows_in_who_goes, about, card_banner_path, shows_card_banner')
			// Filtered on the member's own id: with access to "Leden" the same select would return every member.
			.eq('id', memberId)
			.single()
			.throwOnError(),
		// What they gave on Ko-fi (Geld), which a member may not read themselves: always one row.
		supabase.rpc('my_support').single().throwOnError(),
	]);

	return {
		name: data.display_name ?? data.discord_name,
		profile: {
			displayName: data.display_name ?? '',
			favouriteAnime: data.favourite_anime ?? '',
			cardPhoto: data.card_photo,
			isOnThankYouWall: data.show_on_thank_you_wall,
			isShownInWhoGoes: data.shows_in_who_goes,
			about: data.about ?? '',
			banner: toCardBanner(data.card_banner_path),
			isBannerShown: data.shows_card_banner,
		},
		canBeOnThankYouWall: support.may_be_on_thank_you_wall,
		savedBannerPath: data.card_banner_path,
	};
};

// The member's own row as the form on "Jij › Gegevens" holds it: their name, the fields they may change, and the
// banner the row points at.
export const ownDetailsQuery = (memberId: number) => queryOptions({
	queryKey: ['me', 'details'],
	queryFn: () => loadOwnDetails(memberId),
});

// What a save sends: whose row, the fields as the form holds them, and the banner the row points at now.
type OwnDetailsSave = {
	memberId: number;
	profile: OwnProfile;
	savedBannerPath: string | null;
};

// Saves the form to the member's own row. A banner just picked goes up first, in its widths, inside the member's own
// folder (the only one the upload policy allows). When the row is not saved, that new banner goes again; once it is,
// the banner it replaced goes.
const saveOwnDetails = async ({ memberId, profile, savedBannerPath }: OwnDetailsSave): Promise<void> => {
	const bannerPath = await storePickedImage(CARD_BANNER_BUCKET, profile.banner, { folder: `${memberId}/` });

	try {
		// An empty field is stored as nothing (null): the card then shows the Discord name, and the database refuses an
		// empty text.
		await getSupabase()
			.from('members')
			.update({
				display_name: profile.displayName.trim() || null,
				favourite_anime: profile.favouriteAnime.trim() || null,
				card_photo: profile.cardPhoto,
				show_on_thank_you_wall: profile.isOnThankYouWall,
				shows_in_who_goes: profile.isShownInWhoGoes,
				about: profile.about.trim() || null,
				card_banner_path: bannerPath,
				shows_card_banner: profile.isBannerShown,
			})
			.eq('id', memberId)
			.throwOnError();
	} catch (error) {
		// The row does not point at the banner just uploaded, so nothing would ever show or remove it.
		if (bannerPath && profile.banner?.file) {
			await removeImage(CARD_BANNER_BUCKET, bannerPath);
		}

		throw error;
	}

	// The banner that was replaced or taken away goes once the row no longer points at it. When that fails, its files
	// stay in the member's own folder, where nobody sees them, until the account goes.
	if (savedBannerPath && savedBannerPath !== bannerPath) {
		await removeImage(CARD_BANNER_BUCKET, savedBannerPath);
	}
};

// Saves the form: "Opslaan" on "Jij › Gegevens". The card on "Jij › Overzicht" shows the same name, anime and photo,
// so everything about the member loads again.
export const useSaveOwnDetails = () => useSave({
	save: saveOwnDetails,
	success: 'Je gegevens zijn opgeslagen.',
	failure: 'Je gegevens zijn niet opgeslagen. Probeer het nog eens.',
	refresh: [['me']],
});
