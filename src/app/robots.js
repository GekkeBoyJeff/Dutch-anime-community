// What search engines may read on the site: everything but the dashboard and the page editor's preview, with the
// address of the sitemap. The deploy of the test site writes its own robots.txt over this one, which shuts everything
// out, because the test site holds test data.

import { buildSiteUrl } from '@/lib/buildSiteUrl';

export const dynamic = 'force-static';

const robots = () => ({
	rules: {
		userAgent: '*',
		allow: '/',
		disallow: ['/dashboard/', '/voorbeeld/'],
	},
	sitemap: buildSiteUrl('/sitemap.xml'),
});

export default robots;
