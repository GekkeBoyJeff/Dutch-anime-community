// What: the public address of an event's photo from its path in Storage, the name of the bucket that holds the photos
// (EVENT_PHOTO_BUCKET), and which files it takes (EVENT_PHOTO_TYPES, MAX_EVENT_PHOTO_BYTES).
// Why: the pages of "Evenementen", Geld and the event form show an event's photo, and the site's build puts it on the
// event's page and cards, so all of them build its address the same way. Every upload, copy, delete and address names
// the bucket through the one constant, because storage.from() does not check the name. The client is optional: the
// dashboard uses the browser's, the default, and the site's build passes its own; getPublicUrl only builds the address,
// without a request.
// Use: const url = getEventPhotoUrl(path); (in the browser) or getEventPhotoUrl(path, supabase); (at the build)

import type { SupabaseClient } from '@supabase/supabase-js';

import { getSupabase } from '@/data/supabase';
import type { Database } from '@/types/database.types';

// The public bucket that holds the events' photos, so the address works without signing in.
export const EVENT_PHOTO_BUCKET = 'event-photos' as const;

// The files the bucket accepts: a photo of at most 5 MB.
export const EVENT_PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_EVENT_PHOTO_BYTES = 5 * 1024 * 1024;

export const getEventPhotoUrl = (path: string, supabase: SupabaseClient<Database> = getSupabase()): string => {
	return supabase.storage.from(EVENT_PHOTO_BUCKET).getPublicUrl(path).data.publicUrl;
};
