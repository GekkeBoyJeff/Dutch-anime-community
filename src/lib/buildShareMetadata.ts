// What: the part of a site page's metadata that says where it lives and what a shared link to it shows: its canonical
// address, and the Open Graph title, description, image, site name and language.
// Why: search engines read the canonical address so one page is not counted twice; WhatsApp, Discord and Google read Open
// Graph for a link's preview. Next.js replaces a parent's openGraph as a whole when a page sets one, so every page goes
// through this one function and never forgets the site name or the language.
// Use: return { title, description, ...buildShareMetadata({ path: '/agenda', title, description, image }) };

import type { Metadata } from 'next';

import { SITE_NAME } from '@/lib/buildSiteUrl';
import type { ShareCardImage } from '@/lib/content/buildContentUrls';

type SharePage = {
	// The page's path ('/', '/agenda'). Next.js makes it a full address, with the slash the site's addresses end in.
	path: string;
	title: string;
	description?: string;
	// The page's own photo, or its share card with its size (buildShareCardImage).
	image: string | ShareCardImage;
	// What the page is to a link preview: a news post is an article. Defaults to 'website'.
	type?: 'website' | 'article';
};

export const buildShareMetadata = ({ path, title, description, image, type = 'website' }: SharePage): Metadata => ({
	alternates: {
		canonical: path,
	},
	openGraph: {
		type,
		siteName: SITE_NAME,
		locale: 'nl_NL',
		url: path,
		title,
		description,
		images: [image],
	},
});
