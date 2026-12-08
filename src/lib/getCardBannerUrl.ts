// What: the public address of a team card's banner from its path in Storage, and the name of the bucket that holds the
// banners (CARD_BANNER_BUCKET).
// Why: "Jij › Gegevens" shows the banner a member picked, and the TeamGrid loader puts it on their card on Het team, so
// both build its address the same way. Every upload, delete and address names the bucket through the one constant,
// because storage.from() does not check the name. The caller passes its own client: the site's build has a client of
// its own, and getPublicUrl only builds the address, without a request.
// Use: const url = getCardBannerUrl(supabase, path); getSupabase().storage.from(CARD_BANNER_BUCKET).remove(paths);

import type { SupabaseClient } from '@supabase/supabase-js';

import type { Database } from '@/types/database.types';

// The public bucket that holds the banners, each member's in a folder of their own.
export const CARD_BANNER_BUCKET = 'card-banners' as const;

export const getCardBannerUrl = (supabase: SupabaseClient<Database>, path: string): string => {
	return supabase.storage.from(CARD_BANNER_BUCKET).getPublicUrl(path).data.publicUrl;
};
