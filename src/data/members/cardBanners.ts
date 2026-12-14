// What: the public address of a team card's banner from its path in Storage, and the name of the bucket that holds the
// banners (CARD_BANNER_BUCKET).
// Why: "Jij › Gegevens" shows the banner a member picked. Every upload, delete and address names the bucket through the
// one constant, because storage.from() does not check the name. getPublicUrl only builds the address, without a
// request.
// Use: const url = getCardBannerUrl(path);

import { getSupabase } from '@/data/supabase';

// The public bucket that holds the banners, each member's in a folder of their own.
export const CARD_BANNER_BUCKET = 'card-banners' as const;

export const getCardBannerUrl = (path: string): string => {
	return getSupabase().storage.from(CARD_BANNER_BUCKET).getPublicUrl(path).data.publicUrl;
};
