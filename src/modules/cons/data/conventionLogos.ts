// What: the public address of a convention's logo from its path in Storage, and the name of the bucket that holds the
// logos (CONVENTION_LOGO_BUCKET).
// Why: the list of Cons, a convention's page, its dialog and the search show the logo, so all of them build its address
// the same way. Every upload, delete and address names the bucket through the one constant, because storage.from() does
// not check the name.
// Use: const logoUrl = getConventionLogoUrl(convention.logo_path); // undefined for a convention without a logo

import { getSupabase } from '@/data/supabase';

// The public bucket that holds the logos of the conventions, so the address works without signing in.
export const CONVENTION_LOGO_BUCKET = 'convention-logos' as const;

export const getConventionLogoUrl = (path: string | null): string | undefined => {
	if (path === null) {
		return undefined;
	}

	return getSupabase().storage.from(CONVENTION_LOGO_BUCKET).getPublicUrl(path).data.publicUrl;
};
