import type { Metadata } from 'next';

import { buildShareMetadata } from '@/lib/buildShareMetadata';
import { SITE_NAME } from '@/lib/buildSiteUrl';
import { buildGraph, buildOrganization, buildWebSite } from '@/lib/buildStructuredData';
import JsonLd from '@/materials/basics/JsonLd/JsonLd';
import PageBlocks from '@/materials/contentBlocks/PageBlocks/PageBlocks';
import SiteFrame from '@/materials/structures/SiteFrame/SiteFrame';
import { loadPage, loadPageFrame, loadStoredPages } from '@/modules/content/data/livePage';
import { checkStoredBlocks } from '@/modules/content/lib/storedBlockSchema';

// Every page of the site made in the page editor ("Inhoud › Pagina's"), at its own address: /, /agenda,
// /over-dac/geschiedenis. Its blocks, title and description come from Supabase (livePage.ts), and so do its menu bar
// and footer (its own, or Home's), so a new page needs no code. [[...slug]] is an optional catch-all: it takes every
// address, / included, except where a folder of its own wins (login, voorbeeld, events/<slug>, nieuws/<slug>); the
// database keeps pages off those addresses.

type SitePageProps = {
	// The parts of the address: ['over-dac', 'geschiedenis'] for /over-dac/geschiedenis, none for Home. Next.js hands a
	// page its address parts as a promise.
	params: Promise<{ slug?: string[] }>;
};

// Only the pages in the database exist; any other address is a 404.
export const dynamicParams = false;

// The address of the page from the parts of its URL.
const getPath = (slug?: string[]): string => `/${(slug ?? []).join('/')}`;

// The site is a static export, so the build makes one page per address that generateStaticParams returns: every page
// that is on the site, Home as an address without parts. First the build lays the stored blocks of all of them beside
// their editor files, here and not in livePage.ts, because the editors' preview takes livePage.ts into the browser.
// `next dev` calls this on every visit, with NODE_ENV set to development; `next build` sets it to production.
export const generateStaticParams = async () => {
	const pages = await loadStoredPages();

	if (process.env.NODE_ENV === 'production') {
		checkStoredBlocks(pages);
	}

	return pages.map(({ path }) => ({
		slug: path === '/' ? [] : path.slice(1).split('/'),
	}));
};

// The <title> and the description for Google, from the page's settings, and its canonical address and link preview:
// its share card. Home is called after the site alone; every other page fills in the root layout's title template
// ("Agenda · Dutch Anime Community"). A page without a description of its own keeps the root layout's, the site's.
export const generateMetadata = async ({ params }: SitePageProps): Promise<Metadata> => {
	const { slug } = await params;
	const path = getPath(slug);
	const { settings } = await loadPage(path);
	const isHome = path === '/';
	const title = isHome ? SITE_NAME : settings.title;
	const description = settings.description || undefined;

	return {
		title: isHome ? { absolute: title } : title,
		description,
		...buildShareMetadata({
			path,
			title,
			description,
		}),
	};
};

const SitePage = async ({ params }: SitePageProps) => {
	const { slug } = await params;
	const path = getPath(slug);
	const [{ blocks }, frame] = await Promise.all([
		loadPage(path),
		loadPageFrame(path),
	]);
	// Home says what the site and DAC are, for search engines; the footer's social links are DAC's profiles elsewhere.
	const homeStructuredData = path === '/'
		? buildGraph([buildOrganization((frame.footer.socials ?? []).map((social) => social.url)), buildWebSite()])
		: undefined;

	return (
		<SiteFrame
			navigation={frame.navigation}
			footer={frame.footer}
		>
			{homeStructuredData && <JsonLd data={homeStructuredData} />}
			<PageBlocks items={blocks} />
		</SiteFrame>
	);
};

export default SitePage;
