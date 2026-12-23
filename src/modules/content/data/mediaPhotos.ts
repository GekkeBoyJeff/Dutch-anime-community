// What: the address of a photo of the media library from its path, and the name of the bucket that holds the photos
// (MEDIA_BUCKET).
// Why: "Inhoud" shows the library's photos and the ones a post, a block or a page's share picture points at, and the
// site's build puts a post's photos on its article, so all of them build the address the same way. Every upload,
// delete and address names the bucket through the one constant, because storage.from() does not check the name. The
// client is optional because the dashboard's screens use the browser's, the default, and the build's loaders pass their
// own; getPublicUrl only builds the address, without a request. It is a small file of its own, apart from media.ts,
// because the build's server code imports it and must not import the query hooks and toasts that media.ts holds.
// Use: const url = getMediaUrl(path); (in the browser) or getMediaUrl(path, supabase); (at the build)

import type { SupabaseClient } from '@supabase/supabase-js';

import { getSupabase } from '@/data/supabase';
import type { Database } from '@/types/database.types';

// The public bucket that holds the photos of the media library, so the site shows a photo without signing in.
export const MEDIA_BUCKET = 'media' as const;

// A path that starts with "/" is a file of the site itself (public/media/), and a full address (http…) is passed on as
// it is; any other path is a file in the bucket.
export const getMediaUrl = (path: string, supabase: SupabaseClient<Database> = getSupabase()): string => {
	if (path.startsWith('/') || path.startsWith('http')) {
		return path;
	}

	return supabase.storage.from(MEDIA_BUCKET).getPublicUrl(path).data.publicUrl;
};
