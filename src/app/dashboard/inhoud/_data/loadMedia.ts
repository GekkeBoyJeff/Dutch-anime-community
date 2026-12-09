// What: the media library of Inhoud: every photo, newest first, as a query (mediaQuery), the address of a photo
// (getMediaUrl), and what an upload may be (MEDIA_FILE_TYPES, MAX_MEDIA_SIZE).
// Why: "Inhoud › Media" shows the library and "Kies een foto" (MediaPicker) chooses from it, so it loads once for
// both; every photo of a page or a post is shown through getMediaUrl.
// Use: const media = useQuery(mediaQuery()); getMediaUrl(row.path);

import { queryOptions } from '@tanstack/react-query';

import { getSupabase } from '@/lib/supabase';
import type { Database } from '@/types/database.types';

export type MediaRow = Database['public']['Tables']['media']['Row'];

// The public bucket that holds the photos of the media library.
export const MEDIA_BUCKET = 'media' as const;

// The photo types the media bucket takes.
export const MEDIA_FILE_TYPES = 'image/jpeg,image/png,image/webp,image/svg+xml';

// The biggest photo that may be uploaded: 10 MB, the limit of the bucket.
export const MAX_MEDIA_SIZE = 10 * 1024 * 1024;

// The address of a photo. A path that starts with "/" is a file of the site itself (public/media/), and a full address
// (http…) is passed on as it is; any other path is a file in the media bucket, which is public, so its address works
// without signing in.
export const getMediaUrl = (path: string): string => {
	if (path.startsWith('/') || path.startsWith('http')) {
		return path;
	}

	return getSupabase().storage.from(MEDIA_BUCKET).getPublicUrl(path).data.publicUrl;
};

const loadMedia = async (): Promise<MediaRow[]> => {
	const { data, error } = await getSupabase().from('media').select('*').order('created_at', { ascending: false });

	if (error) {
		throw error;
	}

	return data;
};

// Every photo under the key ['content', 'media'], so an upload, a change or a removal loads it again everywhere.
export const mediaQuery = () => queryOptions({
	queryKey: ['content', 'media'],
	queryFn: loadMedia,
});
