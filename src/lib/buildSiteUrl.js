// What: the site's name, and the full address of a path on the public site of this build: http://localhost:3000 on your
// computer, the test site from develop, the live site from main (NEXT_PUBLIC_SITE_URL, which Next.js writes into the
// build; see .env.example); or the site's address alone, without http:// or https:// ("dutchanimecommunity.nl/over-dac").
// Why: signing in with Discord must come back to the site it started on, and a link the dashboard shares or shows (an
// event's page, a survey, a page's address) must lead to the site that holds the same data: test events and surveys
// exist only on the test site. The site's metadata (its canonical addresses, the sitemap, the structured data) is made
// of full addresses too, so every build of the site needs it; Storybook, which draws no metadata, does not. The list of
// pages, the page editor's settings and the publish dialog of a post show where a page lives with the site's address
// alone. Search engines and link previews must read one name for the site, in the <title>, the structured data and
// Open Graph alike, so it is written here once.
// Use: buildSiteUrl('/enquete/?id=12') → 'https://dutchanimecommunity.nl/enquete/?id=12' on the live site;
// `${getSiteHost()}${page.path}`; SITE_NAME

// The site's name, and the short name DAC goes by.
export const SITE_NAME = 'Dutch Anime Community';
export const SITE_SHORT_NAME = 'DAC';

export const buildSiteUrl = (path: string): string => {
	const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;

	if (!siteUrl) {
		throw new Error('Set NEXT_PUBLIC_SITE_URL (see .env.example).');
	}

	return new URL(path, siteUrl).href;
};

// The site's address without http:// or https://, to write before a page's path.
export const getSiteHost = (): string => new URL(buildSiteUrl('/')).host;
