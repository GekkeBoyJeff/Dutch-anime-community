// What: the public address of a team card's banner from its path in Storage, and the name of the bucket that holds the
// banners (CARD_BANNER_BUCKET).
// Why: "Jij › Gegevens" shows the banner a member picked, and the TeamGrid loader puts it on their card on Het team, so
// both build its address the same way. Every upload, delete and address names the bucket through the one constant,
// because storage.from() does not check the name. The client is optional: "Jij" uses the browser's, the default, and
// the site's build passes its own; getPublicUrl only builds the address, without a request.
// Use: const url = getCardBannerUrl(path); (in the browser) or getCardBannerUrl(path, supabase); (at the build)

import type { SupabaseClient } from '@supabase/supabase-js';

import { getSupabase } from '@/data/supabase';
import type { Database } from '@/types/database.types';

// The public bucket that holds the banners, each member's in a folder of their own.
export const CARD_BANNER_BUCKET = 'card-banners' as const;

export const getCardBannerUrl = (path: string, supabase: SupabaseClient<Database> = getSupabase()): string => {
	return supabase.storage.from(CARD_BANNER_BUCKET).getPublicUrl(path).data.publicUrl;
};
