// What: loads the published posts from "Inhoud › Posts", each as its article at /nieuws/<slug> and as a news card for
// the lists (Home, the news overview, "Meer nieuws"), and shapes one post as its article.
// Why: the news pages and the PostGrid and PostOverview blocks read one list, shaped in one place, and the editors'
// preview shapes a post the same way. RLS gives anon (the build) the published posts only: never a draft, and never a
// paid partnership after its last day (end_expired_posts() ends it).
// Use: const posts = await loadSitePosts(supabase); (the build's client, or the signed-in client in the preview)
// const article = toArticle(post, slug, publishedAt, authorName, supabase); (one post the caller loaded itself)

import type { SupabaseClient } from '@supabase/supabase-js';
import { cache } from 'react';

import { getBuildSupabase } from '@/data/supabase';
import { buildNewsArticle } from '@/lib/buildStructuredData';
import type { StructuredDataNode } from '@/lib/buildStructuredData';
import { formatDate } from '@/lib/formatDates';
import { buildPostSitePath } from '@/lib/urls/buildContentUrls';
import { buildEventSitePath } from '@/lib/urls/buildEventUrls';
import type { IconFact } from '@/materials/components/IconFactList/IconFactList';
import type { PostOverviewItem, PostKind } from '@/materials/contentBlocks/PostOverview/PostOverview';
import type { ArticleFigure, ArticlePost } from '@/modules/content/components/Article/Article';
import { getMediaUrl } from '@/modules/content/data/mediaPhotos';
import type { EventReport } from '@/modules/events/lib/buildPastEventPage';
import type { Database } from '@/types/database.types';

// One published post, as an article and as a card.
export type SitePost = {
	// The last part of the address: /nieuws/<slug>.
	slug: string;
	// The post as its own page.
	article: ArticlePost;
	// The post as a news card in the lists.
	card: PostOverviewItem;
	// When it was last saved, for the sitemap.
	updatedAt: string;
	// What it is for search engines, on its page (structured data).
	structuredData: StructuredDataNode;
	// The slug of the event it is about, when it names one. Defaults to none.
	eventSlug?: string;
};

// Every post is written by an editor; the site says so under the text.
const AUTHOR_ROLE = 'Redacteur';

// What each kind is called in the line above the title of a news card. A paid partnership is called "Samenwerking";
// the word "betaald" never shows on the site.
const KIND_LABELS: Record<PostKind, string> = {
	news: 'Nieuws',
	thankYou: 'Bedankpost',
	partnership: 'Samenwerking',
};

// The columns of a post that its article and its card show, with what it links to: its partnership (a paid post has a
// row there) and its event. The editors' preview reads the same, plus who wrote it.
export const SITE_POST_COLUMNS = `
	id, kind, slug, title, intro, body, photo_path, published_at, updated_at,
	is_with_partner, partner_name, partner_line, partner_button, partner_url, partner_logo_path,
	show_figures, show_photos, show_thanks, figures, photo_paths, thanks_names,
	post_partnerships (post_id),
	events (name, slug, starts_at, place)
`;

// The published posts with what each one links to.
const loadPostRows = async (supabase: SupabaseClient<Database>) => {
	const { data } = await supabase
		.from('posts')
		.select(SITE_POST_COLUMNS)
		// RLS gives the build (anon) only published posts. The preview runs signed in, as an editor who also sees drafts,
		// so the site's rule is written out here as well.
		.eq('status', 'published')
		.order('published_at', { ascending: false })
		.throwOnError();

	return data;
};

type SitePostRow = Awaited<ReturnType<typeof loadPostRows>>[number];

// A post changed this long after it was published says when ("Bijgewerkt op …"); publishing itself saves it too.
const CHANGED_AFTER_MS = 60 * 1000;

// The site of a partner as people read it: "cosplaycollective.nl" for https://www.cosplaycollective.nl/.
const formatSite = (url: string): string => {
	try {
		return new URL(url).hostname.replace(/^www\./, '');
	} catch {
		return url;
	}
};

// Under the photo: when it was placed (and changed after that), the event it is about, and the partner it is with. A
// paid partnership names its partner in the yellow tag instead.
const buildPostFacts = (post: SitePostRow, publishedAt: string, isPaid: boolean): IconFact[] => {
	const changedAt = new Date(post.updated_at);
	const isChanged = changedAt.getTime() - new Date(publishedAt).getTime() > CHANGED_AFTER_MS;
	const facts: IconFact[] = [
		{
			icon: 'calendar',
			value: `Geplaatst op ${formatDate(publishedAt, 'dayWithYear')}`,
			note: isChanged ? `Bijgewerkt op ${formatDate(changedAt, 'day')} om ${formatDate(changedAt, 'time')}` : undefined,
		},
	];
	const event = post.events;

	// An event without a date is a draft, which the site does not show.
	if (event?.starts_at) {
		facts.push({
			icon: 'ticket',
			value: event.name,
			url: buildEventSitePath(event.slug),
			note: [formatDate(event.starts_at, 'day'), event.place].filter(Boolean).join(' · '),
		});
	}

	if (post.is_with_partner && post.partner_name && !isPaid) {
		facts.push({
			icon: 'users',
			lead: 'Samen met',
			value: post.partner_name,
			url: post.partner_url ?? undefined,
			note: post.partner_url ? formatSite(post.partner_url) : undefined,
		});
	}

	return facts;
};

// A post as its article, for its page on the site and for the editors' preview. The caller gives its address, when it
// was published and who wrote it, which a draft in the preview does not have yet.
export const toArticle = (post: SitePostRow, slug: string, publishedAt: string, authorName: string, supabase: SupabaseClient<Database>): ArticlePost => {
	const isThankYou = post.kind === 'thank_you';
	const isPaid = post.post_partnerships !== null;
	let kind: ArticlePost['kind'] = 'news';

	if (isThankYou) {
		kind = 'thankYou';
	} else if (isPaid) {
		kind = 'partnership';
	}

	// A thank-you post's figures, photos and staff, each only when the editor left it on.
	let thanks: ArticlePost['thanks'];

	if (isThankYou) {
		thanks = {
			figures: post.show_figures ? (post.figures as ArticleFigure[]) : [],
			photos: post.show_photos ? post.photo_paths.map((path) => ({ src: getMediaUrl(path, supabase), alt: '' })) : [],
			staff: post.show_thanks ? post.thanks_names : [],
		};
	}

	return {
		slug,
		kind,
		date: formatDate(publishedAt, 'day'),
		title: post.title,
		intro: post.intro,
		media: post.photo_path
			? {
				src: getMediaUrl(post.photo_path, supabase),
				alt: '',
			}
			: undefined,
		author: {
			name: authorName,
			role: AUTHOR_ROLE,
		},
		paidBy: isPaid && post.partner_name
			? {
				name: post.partner_name,
				url: post.partner_url ?? undefined,
			}
			: undefined,
		facts: buildPostFacts(post, publishedAt, isPaid),
		text: post.body || undefined,
		thanks,
	};
};

// Every published post, newest first, as its article and as a card. post_authors() gives who published each one,
// because anon may not read the members table. A deleted account shows "Verwijderd lid", as the database names it.
// cache() (from React) keeps the result for one render, so generateMetadata and the page share a single load.
export const loadSitePosts = cache(async (supabase: SupabaseClient<Database>): Promise<SitePost[]> => {
	const [rows, authorsResult] = await Promise.all([loadPostRows(supabase), supabase.rpc('post_authors').throwOnError()]);

	const posts: SitePost[] = [];

	for (const row of rows) {
		// A published post always has its slug and the moment it was published (a check on posts); the generated type
		// cannot know that.
		if (!row.slug || !row.published_at) {
			continue;
		}

		const authorName = authorsResult.data.find((author) => author.post_id === row.id)?.name ?? 'Verwijderd lid';
		const article = toArticle(row, row.slug, row.published_at, authorName, supabase);

		posts.push({
			slug: row.slug,
			article,
			card: {
				title: article.title,
				label: KIND_LABELS[article.kind],
				kind: article.kind,
				date: article.date,
				intro: article.intro,
				media: article.media,
				author: {
					name: article.author.name,
					role: article.author.role,
				},
				url: buildPostSitePath(row.slug),
			},
			updatedAt: row.updated_at,
			eventSlug: row.events?.slug,
			structuredData: buildNewsArticle({
				path: buildPostSitePath(row.slug),
				headline: article.title,
				publishedAt: row.published_at,
				updatedAt: row.updated_at,
				imageUrl: article.media?.src,
				sponsorName: article.paidBy?.name,
			}),
		});
	}

	return posts;
});

// The report of an event: the newest thank-you post that names it, as its address and its main photo. Posts come
// newest first, so the first one found is the newest.
export const findEventReport = (posts: SitePost[], eventSlug: string): EventReport | undefined => {
	const report = posts.find((post) => post.eventSlug === eventSlug && post.article.kind === 'thankYou');

	if (!report) {
		return undefined;
	}

	return {
		url: buildPostSitePath(report.slug),
		media: report.article.media,
	};
};

// The published posts as the build reads them, signed out: what the news pages of the site are made from.
export const loadPublishedPosts = () => loadSitePosts(getBuildSupabase());
