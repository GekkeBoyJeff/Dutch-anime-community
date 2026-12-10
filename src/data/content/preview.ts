// What the editors' preview of the site loads: the version of a page that is not live yet with what it holds for its
// frame, or a post in the shape of the site's article; and what its blocks, its menu bar and its footer show from other
// modules. It runs in the browser with the editor's session, so RLS gives a draft only to "Inhoud"; anyone else sees
// what is live.

import { loadFramePages } from '@/data/content/pageFrame';
import type { FramePage } from '@/data/content/pageFrame';
import { loadTeamFaces } from '@/data/members/team';
import { getSupabase } from '@/data/supabase';
import type { SiteNavigation } from '@/lib/content/buildNavigation';
import type { FillBlock, PageBlock } from '@/lib/content/pageVersion';
import { formatDate } from '@/lib/formatDates';
import type { AvatarProps } from '@/materials/basics/Avatar/Avatar';
import { CONTENT_BLOCKS } from '@/materials/contentBlocks/contentBlocks';
import type { ArticlePost } from '@/materials/structures/Article/Article';
import type { FooterProps } from '@/materials/structures/Footer/Footer';

// What the preview shows: still loading, a page's blocks with what it holds for its frame (its address, its own menu
// bar and footer, its current item), a post, or nothing (no such row, or not allowed to see it).
export type PreviewContent =
	| { kind: 'loading' }
	| { kind: 'page'; blocks: PageBlock[]; frame?: FramePage }
	| { kind: 'post'; post: ArticlePost }
	| { kind: 'nothing' };

// The address of a photo: a file of the site itself ("/media/…") or a file in the public media bucket.
const getPhotoUrl = (path: string): string => (path.startsWith('/')
	? path
	: getSupabase().storage.from('media').getPublicUrl(path).data.publicUrl);

// The open version of a page (a draft, or waiting for approval) for Inhoud, otherwise the live version, with what it
// holds for its frame. RLS gives a draft only to Inhoud, so anyone else sees the page as it is live.
export const loadPageVersion = async (pageId: number): Promise<PreviewContent> => {
	const { data } = await getSupabase()
		.from('page_versions')
		.select('blocks, status, path, navigation, footer, active_menu_url')
		.eq('page_id', pageId)
		.in('status', ['draft', 'waiting', 'returned', 'live'])
		.throwOnError();

	const open = data.find((version) => version.status !== 'live') ?? data[0];

	if (!open) {
		return { kind: 'nothing' };
	}

	return {
		kind: 'page',
		blocks: open.blocks as PageBlock[],
		frame: {
			path: open.path ?? '/',
			// Stored as the props of Navigation and Footer (JSON); null means the page follows Home.
			navigation: (open.navigation ?? undefined) as SiteNavigation | undefined,
			footer: (open.footer ?? undefined) as FooterProps | undefined,
			activeMenuUrl: open.active_menu_url ?? undefined,
		},
	};
};

// A post with what sits beside it, in the shape of the site's article.
export const loadPost = async (postId: number): Promise<ArticlePost | undefined> => {
	const supabase = getSupabase();
	const { data: post } = await supabase
		.from('posts')
		.select('*, post_partnerships (post_id), events (name, slug, starts_at, place)')
		.eq('id', postId)
		.maybeSingle()
		.throwOnError();

	if (!post) {
		return undefined;
	}

	const authorId = post.published_by ?? post.created_by;
	const people = authorId === null
		? { data: [] }
		: await supabase.rpc('content_people', { member_ids: [authorId] });
	const author = people.data?.[0];
	const isPaid = post.post_partnerships !== null;
	const event = post.events;
	let aside: ArticlePost['aside'];

	if (post.is_with_partner && post.partner_name) {
		aside = {
			label: 'Over de partner',
			title: post.partner_name,
			text: post.partner_line ?? undefined,
			// The partner's letters when there is no logo: the first letter of each word, at most three ("DCC").
			logoUrl: post.partner_logo_path ? getPhotoUrl(post.partner_logo_path) : undefined,
			action: post.partner_button && post.partner_url
				? {
					value: post.partner_button,
					url: post.partner_url,
					target: '_blank',
					variant: 'outline',
				}
				: undefined,
		};
	} else if (event) {
		const startsAt = new Date(event.starts_at);

		aside = {
			label: 'Over dit evenement',
			title: event.name,
			detail: [formatDate(startsAt, 'day'), event.place].filter(Boolean).join(' · '),
			date: {
				day: formatDate(startsAt, 'dayNumber'),
				month: formatDate(startsAt, 'shortMonth'),
			},
			link: {
				value: 'Bekijk in de agenda',
				url: `/events/${event.slug}`,
			},
		};
	}

	const isThankYou = post.kind === 'thank_you';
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
			figures: post.show_figures ? (post.figures as { value: string; label: string }[]) : [],
			photos: post.show_photos ? post.photo_paths.map((path) => ({ src: getPhotoUrl(path), alt: '' })) : [],
			staff: post.show_thanks ? post.thanks_names : [],
		};
	}

	return {
		slug: post.slug ?? 'voorbeeld',
		kind,
		date: formatDate(post.published_at ?? new Date(), 'day'),
		title: post.title,
		intro: post.intro,
		media: post.photo_path
			? {
				src: getPhotoUrl(post.photo_path),
				alt: '',
			}
			: undefined,
		author: {
			name: author?.name ?? 'Verwijderd lid',
			role: 'Redacteur',
		},
		paidBy: isPaid ? post.partner_name ?? undefined : undefined,
		text: post.body || undefined,
		aside,
		thanks,
	};
};

// Reads, for each kind of block among these names that has a loader (its `load` in contentBlocks.ts), what it shows,
// with the signed-in client, and gives how to fill each block of that kind.
export const loadPageFills = async (blockNames: string[]): Promise<Record<string, FillBlock>> => {
	const fills: Record<string, FillBlock> = {};

	await Promise.all(blockNames.map(async (kind) => {
		const load = CONTENT_BLOCKS[kind]?.load;

		if (load) {
			fills[kind] = await load(getSupabase());
		}
	}));

	return fills;
};

// What the menu bar and the footer around a previewed page need: what every live page holds for the frame (its address,
// its own menu bar and footer or none, its current item), and the team's faces for a card that asks for them.
export type LoadedPreviewFrame = {
	pages: FramePage[];
	teamFaces: AvatarProps[];
};

export const loadPreviewFrame = async (): Promise<LoadedPreviewFrame> => {
	const [pages, teamFaces] = await Promise.all([
		loadFramePages(getSupabase()),
		loadTeamFaces(getSupabase()),
	]);

	return {
		pages,
		teamFaces,
	};
};
