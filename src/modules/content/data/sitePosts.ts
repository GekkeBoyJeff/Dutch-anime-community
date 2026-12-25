// What: loads the published posts from "Inhoud › Posts", each as its article at /nieuws/<slug> and as a news card for
// the lists (Home, the news overview, "Meer nieuws"), and shapes one post as its article.
// Why: the news pages and the PostGrid and PostOverview blocks read one list, shaped in one place, and the editors'
// preview shapes a post the same way. RLS gives anon (the build) the published posts only: never a draft, and never a
// paid partnership after its last day (end_expired_posts() ends it).
// Use: const posts = await loadSitePosts(supabase); (the build's client, or the signed-in client in the preview)
// const article = toArticle(post, publishedAt, authorName, supabase); (one post the caller loaded itself)

import type { SupabaseClient } from '@supabase/supabase-js';
import { cache } from 'react';

import { getBuildSupabase } from '@/data/supabase';
import { buildNewsArticle } from '@/lib/buildStructuredData';
import { formatDate } from '@/lib/formatDates';
import { buildPostSitePath } from '@/lib/urls/buildContentUrls';
import { buildEventSitePath } from '@/lib/urls/buildEventUrls';
import { getMediaUrl } from '@/modules/content/data/mediaPhotos';
import { formatPartnerSite } from '@/modules/content/lib/formatPartnerSite';
import type { Database } from '@/types/database.types';
import type { StructuredDataNode } from '@/types/shapeNames';
import type { IconFactListProps, MediaProps } from '@/types/shapes';

type IconFact = IconFactListProps['items'][number];

// The kinds of post, which the filters keep. A news post with a paid partner is still news, but lists call it
// "Samenwerking"; the word "betaald" never shows on the site.
export type PostKind = 'news' | 'thankYou' | 'partnership';

// One post on the overview: its news card, and its kind for the filters.
export type PostOverviewItem = PostCardProps & {
	// The kind of post (see PostKind).
	kind: PostKind;
};

// Who wrote a post: the editor who published it.
type ArticleAuthor = {
	// Their name, in "Geschreven door …".
	name: string;
	// What they do at DAC: 'Redacteur'.
	role: string;
};

// One figure of a thank-you post: '412' and 'kaarten gescand'.
export type ArticleFigure = {
	// The number, large: '412'.
	value: string;
	// What it counts, under the number: 'kaarten gescand'.
	label: string;
};

// The partner of a paid partnership, once, in the yellow tag beside the kind: "In samenwerking met …".
type ArticlePaidBy = {
	// Their name.
	name: string;
	// Their site, behind the name.
	url?: string;
};

// A post as the article shows it: the fields of the post editor, with the dates and the author from publishing.
export type ArticlePost = {
	// News, a thank-you post, or a paid partnership (shown as "Samenwerking" in lists).
	kind: PostKind;
	// When it was published, written out, for lists and cards; the post itself says it in its facts.
	date: string;
	// The title, as the page's <h1>.
	title: string;
	// The short description under the title, and the line on its card.
	intro: string;
	// The photo that fills the head. Defaults to none: the head is in words on white.
	media?: MediaProps;
	// Who wrote it, at the bottom.
	author: ArticleAuthor;
	// A paid partnership's partner.
	paidBy?: ArticlePaidBy;
	// The facts under the photo: when it was placed (and changed), the event it is about, the partner it is with.
	facts: IconFact[];
	// The text, with its headings, as simple HTML. Defaults to none: the post shows only its title and description.
	text?: string;
	// A thank-you post's figures, photos and staff.
	thanks?: ArticleThanks;
};

// The parts of a thank-you post (bedankpost) that come from its event. The editor can leave each one out.
type ArticleThanks = {
	// The figures of the con: a number and what it counts. A figure of 0 is left out.
	figures?: ArticleFigure[];
	// The photos of the event from Media, newest first: five show in the photo block, the viewer shows all of them.
	photos?: MediaProps[];
	// The first names of the staff who want to be on the site.
	staff?: string[];
};

// Who wrote the post.
type PostCardAuthor = {
	// Their name, e.g. "Name Surname".
	name: string;
	// What they do at DAC, e.g. "Redacteur".
	role?: string;
	// Their Discord photo.
	avatarUrl?: string;
};

// What PostCard shows of one news post; loadSitePosts makes it for every published post, as part of its card
// (PostOverviewItem).
export type PostCardProps = {
	// The headline.
	title: string;
	// What kind of post it is, the first word of the line above the title: "Nieuws", "Bedankpost" or "Samenwerking".
	label: string;
	// When it was posted, written out, e.g. "12 november". Lists and cards show it; the post itself does not. Defaults to
	// none.
	date?: string;
	// The first lines of the post; the card shows two lines at most.
	intro?: string;
	// The photo. Without one the grey frame shows (PhotoPlaceholder).
	media?: MediaProps;
	// Who wrote it, shown under the first lines. On the news overview only the newest post gets it.
	author?: PostCardAuthor;
	// Where the post leads. The whole post is the link.
	url?: string;
};

// The thank-you post of an event: a post on the news pages that names the event.
export type EventReport = {
	// The address of the post.
	url: string;
	// Its main photo.
	media?: MediaProps;
};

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
	is_with_partner, partner_name, partner_url,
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
			note: post.partner_url ? formatPartnerSite(post.partner_url) : undefined,
		});
	}

	return facts;
};

// A post as its article, for its page on the site and for the editors' preview. The caller gives when it was published
// and who wrote it, which a draft in the preview does not have yet.
export const toArticle = (post: SitePostRow, publishedAt: string, authorName: string, supabase: SupabaseClient<Database>): ArticlePost => {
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
	const [rows, authorsResult] = await Promise.all([loadPostRows(supabase), supabase.rpc('post_authors', undefined, { get: true }).throwOnError()]);

	const posts: SitePost[] = [];

	for (const row of rows) {
		// A published post always has its slug and the moment it was published (a check on posts); the generated type
		// cannot know that.
		if (!row.slug || !row.published_at) {
			continue;
		}

		const authorName = authorsResult.data.find((author) => author.post_id === row.id)?.name ?? 'Verwijderd lid';
		const article = toArticle(row, row.published_at, authorName, supabase);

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
