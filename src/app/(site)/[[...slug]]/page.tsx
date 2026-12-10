import type { Metadata } from 'next';

import { loadPage, loadPageFrame, loadPagePaths } from '@/data/content/livePage';
import PageBlocks from '@/materials/site/PageBlocks/PageBlocks';
import SiteFrame from '@/materials/structures/SiteFrame/SiteFrame';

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
// that is on the site, Home as an address without parts.
export const generateStaticParams = async () => {
	const paths = await loadPagePaths();

	return paths.map((path) => ({
		slug: path === '/' ? [] : path.slice(1).split('/'),
	}));
};

// The <title> and the description for Google, from the page's settings. Home is called after the site alone; every
// other page fills in the title template of the root layout ("Agenda · Dutch Anime Community").
export const generateMetadata = async ({ params }: SitePageProps): Promise<Metadata> => {
	const { slug } = await params;
	const path = getPath(slug);
	const { settings } = await loadPage(path);

	if (path === '/') {
		return {
			title: {
				absolute: 'Dutch Anime Community',
			},
			description: settings.description,
		};
	}

	return {
		title: settings.title,
		description: settings.description,
	};
};

const SitePage = async ({ params }: SitePageProps) => {
	const { slug } = await params;
	const path = getPath(slug);
	const [{ blocks }, frame] = await Promise.all([
		loadPage(path),
		loadPageFrame(path),
	]);

	return (
		<SiteFrame
			navigation={frame.navigation}
			footer={frame.footer}
		>
			<PageBlocks items={blocks} />
		</SiteFrame>
	);
};

export default SitePage;
