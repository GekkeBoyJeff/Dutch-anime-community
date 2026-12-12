// The sitemap search engines read: the address of every page, event and post of the site, with when it last changed
// where the site keeps that, written as sitemap.xml during the build.

import type { MetadataRoute } from 'next';

import { loadSiteAddresses } from '@/data/content/livePage';
import { buildSiteUrl } from '@/lib/buildSiteUrl';

// Written once during the build. The Supabase client asks for fresh data on every fetch, which a static route handler
// may not do; force-cache lets it read during the build.
export const dynamic = 'force-static';
export const fetchCache = 'force-cache';

const sitemap = async (): Promise<MetadataRoute.Sitemap> => (await loadSiteAddresses()).map((address) => ({
	url: buildSiteUrl(address.path),
	lastModified: address.lastModified,
}));

export default sitemap;
