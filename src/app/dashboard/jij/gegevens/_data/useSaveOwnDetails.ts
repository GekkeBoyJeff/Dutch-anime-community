// What: saves the "Jij › Gegevens" form to the signed-in member's own row: a banner just picked goes up first, the row
// is updated, and the banner it replaced goes afterwards. A toast says whether it worked; after a save everything about
// the member loads again.
// Why: the page only shows and edits the form; loading and saving the member's own row live beside it. The card on
// "Jij › Overzicht" shows the same name, anime and photo, so it loads again too.
// Use: const save = useSaveOwnDetails(); save.mutate({ memberId, profile, savedBannerPath });

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { CARD_BANNER_BUCKET } from '@/lib/getCardBannerUrl';
import { getImagePaths } from '@/lib/imageWidths.mjs';
import { getSupabase } from '@/lib/supabase';
import { uploadImage } from '@/lib/uploadImage';
import { notify } from '@/materials/components/Notification/Notification';

import type { CardBanner } from '../_parts/BannerField';

import type { OwnProfile } from './loadOwnDetails';

// What a save sends: whose row, the fields as the form holds them, and the banner the row points at now.
type OwnDetailsSave = {
	memberId: number;
	profile: OwnProfile;
	savedBannerPath: string | null;
};

// Puts a banner just picked in storage, in its widths, inside the member's own folder (the only one the upload policy
// allows), and returns the path the row points at: the new one, the one already there, or null without a banner.
const storeBanner = async (banner: CardBanner | undefined, memberId: number): Promise<string | null> => {
	if (banner?.file) {
		return uploadImage(CARD_BANNER_BUCKET, banner.file, { folder: `${memberId}/` });
	}

	return banner?.path ?? null;
};

// Saves the form to the member's own row. A banner just picked goes up first; the banner it replaced goes afterwards.
const saveOwnDetails = async ({ memberId, profile, savedBannerPath }: OwnDetailsSave): Promise<void> => {
	const bannerPath = await storeBanner(profile.banner, memberId);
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
		.eq('id', memberId);

	if (error) {
		throw error;
	}

	// The banner that was replaced or taken away goes, with its widths, once the row no longer points at it. When that
	// fails, its files stay in the member's own folder, where nobody sees them, until the account goes.
	if (savedBannerPath && savedBannerPath !== bannerPath) {
		await getSupabase().storage.from(CARD_BANNER_BUCKET).remove(getImagePaths(savedBannerPath));
	}
};

export const useSaveOwnDetails = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: saveOwnDetails,
		// The toast shows as soon as the row is saved; the save stays pending until the details have loaded again, so the
		// form never shows the old ones in between.
		onSuccess: () => {
			notify({ title: 'Je gegevens zijn opgeslagen.' });

			return queryClient.invalidateQueries({ queryKey: ['me'] });
		},
		onError: () => notify({
			type: 'error',
			title: 'Je gegevens zijn niet opgeslagen. Probeer het nog eens.',
		}),
	});
};
