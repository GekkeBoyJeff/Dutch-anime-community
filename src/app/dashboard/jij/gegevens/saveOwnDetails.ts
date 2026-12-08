// What: saves the "Jij › Gegevens" form to the signed-in member's own row: a banner just picked goes up first, the row
// is updated, and the banner it replaced goes afterwards. Returns the path of the banner the row now points at.
// Why: the page only shows and edits the form; loading and saving the member's own row live beside it.
// Use: const bannerPath = await saveOwnDetails(identity, profile, savedBannerPath);

import { CARD_BANNER_BUCKET } from '@/lib/getCardBannerUrl';
import { getImagePaths } from '@/lib/imageWidths.mjs';
import { getSupabase } from '@/lib/supabase';
import { uploadImage } from '@/lib/uploadImage';

import type { CardBanner } from './BannerField';
import type { OwnIdentity, OwnProfile } from './loadOwnDetails';

// Puts a banner just picked in storage, in its widths, inside the member's own folder (the only one the upload policy
// allows), and returns the path the row points at: the new one, the one already there, or null without a banner.
const storeBanner = async (banner: CardBanner | undefined, memberId: number): Promise<string | null> => {
	if (banner?.file) {
		return uploadImage(CARD_BANNER_BUCKET, banner.file, { folder: `${memberId}/` });
	}

	return banner?.path ?? null;
};

// Saves the form to the member's own row and returns the path of the banner the row now points at. A banner just picked
// goes up first; the banner it replaced goes afterwards.
export const saveOwnDetails = async (identity: OwnIdentity, profile: OwnProfile, savedBannerPath: string | null): Promise<string | null> => {
	const bannerPath = await storeBanner(profile.banner, identity.memberId);
	// An empty field is stored as nothing (null): the card then shows the Discord name, and the database refuses an empty
	// text.
	const { error } = await getSupabase()
		.from('members')
		.update({
			display_name: profile.displayName.trim() || null,
			favourite_anime: profile.favouriteAnime.trim() || null,
			card_photo: profile.cardPhoto,
			show_on_thank_you_wall: profile.isOnThankYouWall,
			about: profile.about.trim() || null,
			card_banner_path: bannerPath,
			shows_card_banner: profile.isBannerShown,
		})
		.eq('auth_user_id', identity.userId);

	if (error) {
		throw error;
	}

	// The banner that was replaced or taken away goes, with its widths, once the row no longer points at it. When that
	// fails, its files stay in the member's own folder, where nobody sees them, until the account goes.
	if (savedBannerPath && savedBannerPath !== bannerPath) {
		await getSupabase().storage.from(CARD_BANNER_BUCKET).remove(getImagePaths(savedBannerPath));
	}

	return bannerPath;
};
