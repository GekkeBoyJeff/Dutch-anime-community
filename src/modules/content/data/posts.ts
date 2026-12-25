// The posts of "Inhoud › Posts": the list, one post in its editor, adding, saving as you type and publishing. The
// editors read and write every post (RLS); publish_post() sets the address, the date and who wrote it.

import { queryOptions, useQueryClient } from '@tanstack/react-query';
import type { QueryClient } from '@tanstack/react-query';
import { useRef } from 'react';

import { hasErrorCode } from '@/data/hasErrorCode';
import type { Person } from '@/data/loadPeople';
import { getSupabase } from '@/data/supabase';
import { useAutosave } from '@/data/useAutosave';
import { useSave } from '@/data/useSave';
import { formatDate, formatDaysWithMonth, formatWhen } from '@/lib/formatDates';
import type { TagProps } from '@/materials/basics/Tag/Tag';
import { loadContentPeople } from '@/modules/content/data/contentPeople';
import { loadStaff } from '@/modules/content/data/thanks';
import { eventChoicesQuery } from '@/modules/events/data/eventChoices';
import type { Enums, Tables, TablesUpdate } from '@/types/database.types';

// One post as the list shows it: its title, its kind and status in words, and the day it was published or last saved.
export type PostListRow = {
	id: number;
	title: string;
	kind: string;
	status: TagProps;
	date: string;
};

// The title a post without one goes by in the dashboard's lists.
export const UNTITLED_POST = 'Zonder titel';

const loadPosts = async (): Promise<PostListRow[]> => {
	const { data } = await getSupabase()
		.from('posts')
		.select('id, kind, status, title, is_with_partner, updated_at, published_at, post_partnerships (live_until)')
		.order('updated_at', { ascending: false })
		.throwOnError();

	return data.map((post) => {
		const partnership = post.post_partnerships;
		let kind = 'Nieuws';
		let status: TagProps = {
			value: 'Concept',
			tone: 'yellow',
		};

		if (post.kind === 'thank_you') {
			kind = 'Bedankpost';
		} else if (partnership) {
			kind = 'Nieuws · samenwerking';
		} else if (post.is_with_partner) {
			kind = 'Nieuws · met een partner';
		}

		if (post.status === 'published') {
			status = {
				value: partnership ? `Live tot ${formatDate(partnership.live_until, 'shortDay')}` : 'Live',
				tone: 'good',
			};
		} else if (post.status === 'ended') {
			status = {
				value: 'Offline',
				tone: 'expired',
			};
		}

		return {
			id: post.id,
			title: post.title || UNTITLED_POST,
			kind,
			status,
			date: formatWhen(post.published_at ?? post.updated_at, 'day'),
		};
	});
};

// Every post, newest change first, as the rows of "Inhoud › Posts": its title, its kind as the dashboard says it
// ("Nieuws · samenwerking"; the word "betaald" stays out of lists), its status and its date. Each post has its own key
// inside this one, so publishing one loads the list again too.
export const postsQuery = () => queryOptions({
	queryKey: ['content', 'posts'],
	queryFn: loadPosts,
});

const addPost = async (kind: Enums<'post_kind'>): Promise<number> => {
	const { data } = await getSupabase()
		.from('posts')
		.insert({ kind })
		.select('id')
		.single()
		.throwOnError();

	return data.id;
};

// Adds an empty post of one kind: "Nieuwe post" asks for the kind first. It returns the post's id, so the page opens it
// in the editor.
export const useAddPost = () => useSave({
	save: addPost,
	failure: 'De post is niet gemaakt. Probeer het nog eens.',
	refresh: [postsQuery().queryKey],
});

// A paid partnership while it is being filled in: the amount in cents (0 while empty) and the last day (yyyy-mm-dd).
export type PartnershipDraft = {
	amountCents: number;
	liveUntil: string;
};

// An event to pick: its name, and its name with its days ("Dutch Comic Con winter · 21 – 22 november").
export type EventOption = {
	id: number;
	name: string;
	// Its days: "21 – 22 november".
	days: string;
	label: string;
};

// Everything the editor starts with.
export type LoadedPost = {
	post: Tables<'posts'>;
	partnership: PartnershipDraft | null;
	events: EventOption[];
	author?: Person;
	// The staff of each event the post was loaded with or given in its editor, newest first: a thank-you post shows the
	// staff of its own event, so a name that is switched off still shows.
	staff: {
		eventId: number | null;
		people: Person[];
	}[];
};

const loadPost = async (postId: number, ownMemberId: number, client: QueryClient): Promise<LoadedPost | null> => {
	const supabase = getSupabase();
	const [postResult, partnershipResult, events] = await Promise.all([
		supabase.from('posts').select('*').eq('id', postId).maybeSingle().throwOnError(),
		supabase.from('post_partnerships').select('amount_cents, live_until').eq('post_id', postId).maybeSingle().throwOnError(),
		client.query(eventChoicesQuery()),
	]);

	const post = postResult.data;

	if (!post) {
		return null;
	}

	const authorId = post.published_by ?? ownMemberId;
	const people = await loadContentPeople([authorId]);
	let staff: Person[] = [];

	if (post.kind === 'thank_you' && post.event_id !== null) {
		// A failure leaves the staff out instead of failing the post: the names already on the post still show, only
		// without their photo, so the post can still be written.
		staff = await loadStaff(post.event_id).catch(() => []);
	}

	return {
		post,
		partnership: partnershipResult.data
			? {
				amountCents: partnershipResult.data.amount_cents,
				liveUntil: partnershipResult.data.live_until,
			}
			: null,
		events: events.map((event) => {
			const days = formatDaysWithMonth(event.starts_at, event.ends_at ?? event.starts_at);

			return {
				id: event.id,
				name: event.name,
				days,
				label: `${event.name} · ${days}`,
			};
		}),
		author: people.get(authorId),
		staff: [
			{
				eventId: post.event_id,
				people: staff,
			},
		],
	};
};

// One post for its editor: the post, its paid partnership, the events it can be about with their days, who wrote it
// (until it is published, the signed-in member), and a thank-you post's staff; null when the post does not exist. The
// events come from the list "Inhoud" shares.
export const postQuery = (postId: number, ownMemberId: number) => queryOptions({
	queryKey: ['content', 'posts', postId],
	queryFn: ({ client }) => loadPost(postId, ownMemberId, client),
});

// The post as its editor holds it: what is typed, over the loaded post.
export type PostDraft = {
	post: Tables<'posts'>;
	// The paid partnership, or null when it is off.
	partnership: PartnershipDraft | null;
};

// The draft as the editor saves it: with the paid partnership as their screen showed it when they began to change the
// post, so a save can tell whether they changed it.
export type PostDraftToSave = PostDraft & {
	openedPartnership: PartnershipDraft | null;
};

// The fields of a post that are saved, from the post as it is on screen.
const getSavedFields = (post: Tables<'posts'>): TablesUpdate<'posts'> => ({
	title: post.title,
	intro: post.intro,
	body: post.body,
	photo_path: post.photo_path,
	event_id: post.event_id,
	is_with_partner: post.is_with_partner,
	partner_name: post.partner_name,
	partner_url: post.partner_url,
	show_figures: post.show_figures,
	show_photos: post.show_photos,
	show_thanks: post.show_thanks,
	figures: post.figures,
	photo_paths: post.photo_paths,
	thanks_names: post.thanks_names,
});

// What a save does with the paid partnership: undefined leaves it alone (also while it is half filled in), null removes
// it, and a partnership writes it. It is written only when the draft's differs from `saved`, the one this editor last
// knew the database to hold, or when `saved` is 'unknown' because a write of it failed: so a save of only the title
// leaves alone a partnership a colleague set meanwhile. A post saved without a partner always gets the draft's, which is
// then off, because its save writes the whole post and publish_post() refuses a partnership without a partner.
export const findPartnershipToSave = ({ post, partnership }: PostDraft, saved: PartnershipDraft | null | 'unknown'): PartnershipDraft | null | undefined => {
	const isSame = saved !== 'unknown' && partnership?.amountCents === saved?.amountCents && partnership?.liveUntil === saved?.liveUntil;

	if (post.is_with_partner && isSame) {
		return undefined;
	}

	if (partnership !== null && (partnership.amountCents === 0 || !partnership.liveUntil)) {
		return undefined;
	}

	return partnership;
};

// Saves the partnership, or removes it when it is null. A member may change the amount and the last day, never post_id
// (the column grants), which an upsert that writes over a row sets as well: so the upsert only adds a missing row and
// the update sets the two values. When two editors save at once the last values stay; when one takes the partnership
// away between the other's two requests, the update finds no row and that save fails.
const savePartnership = async (postId: number, partnership: PartnershipDraft | null): Promise<void> => {
	const partnerships = getSupabase().from('post_partnerships');

	if (partnership === null) {
		await partnerships.delete().eq('post_id', postId).throwOnError();

		return;
	}

	const values = {
		amount_cents: partnership.amountCents,
		live_until: partnership.liveUntil,
	};

	await partnerships.upsert({
		post_id: postId,
		...values,
	}, { ignoreDuplicates: true }).throwOnError();
	await partnerships.update(values).eq('post_id', postId).select('post_id').single().throwOnError();
};

// Saves the post, and returns the moment it was saved.
const savePost = async (post: Tables<'posts'>): Promise<string> => {
	const { data } = await getSupabase()
		.from('posts')
		.update(getSavedFields(post))
		.eq('id', post.id)
		.select('updated_at')
		.single()
		.throwOnError();

	return data.updated_at;
};

// Changes the post in its cache. A load of the post still on its way is stopped first: it may have read the post before
// the change, and would put that back.
const changeCachedPost = async (queryClient: QueryClient, postId: number, ownMemberId: number, change: (loaded: LoadedPost) => LoadedPost) => {
	const { queryKey } = postQuery(postId, ownMemberId);

	await queryClient.cancelQueries({ queryKey });
	queryClient.setQueryData(queryKey, (loaded) => loaded && change(loaded));
};

// Saves a post as it is typed (useAutosave), and its paid partnership only when this editor changed it
// (findPartnershipToSave): the editor has no save button, and the preview and publishing call flush first. What each
// write saved goes into the post's cache: "Concept · opgeslagen om 10:42" follows without loading the post again, and an
// editor opened again from the cache, also from its copy on the device, starts from what is saved. Only the list loads
// again; a failed save shows as a line above the post, not as a toast.
export const usePostAutosave = (draft: PostDraftToSave | undefined, ownMemberId: number) => {
	const queryClient = useQueryClient();
	// The paid partnership this editor's last save of it wrote. Until then it is undefined, and the one their screen opened
	// with (openedPartnership) counts. From the start of a write until it worked it is 'unknown'.
	const savedPartnership = useRef<PartnershipDraft | null | 'unknown'>(undefined);

	return useAutosave(draft, async (toSave) => {
		const updatedAt = await savePost(toSave.post);

		// Before the partnership is written, so a write of it that fails leaves the post in the cache as it was saved.
		await changeCachedPost(queryClient, toSave.post.id, ownMemberId, (loaded) => ({
			...loaded,
			post: {
				...loaded.post,
				...getSavedFields(toSave.post),
				updated_at: updatedAt,
			},
		}));

		const partnership = findPartnershipToSave(toSave, savedPartnership.current === undefined ? toSave.openedPartnership : savedPartnership.current);

		if (partnership !== undefined) {
			savedPartnership.current = 'unknown';
			await savePartnership(toSave.post.id, partnership);
			savedPartnership.current = partnership;
			await changeCachedPost(queryClient, toSave.post.id, ownMemberId, (loaded) => ({
				...loaded,
				partnership,
			}));
		}

		// Only the list (exact), not this post, which the editor holds.
		await queryClient.invalidateQueries({
			queryKey: postsQuery().queryKey,
			exact: true,
		});
	});
};

// Puts the staff of the event chosen for a thank-you post first in the post's cache, before the staff of the events it
// had: the editor shows the staff of the event on screen, also when it opens again from the cache.
export const useShowChosenStaff = (postId: number, ownMemberId: number) => {
	const queryClient = useQueryClient();

	return (eventId: number, people: Person[]) => changeCachedPost(queryClient, postId, ownMemberId, (loaded) => ({
		...loaded,
		staff: [
			{
				eventId,
				people,
			},
			...loaded.staff.filter((known) => known.eventId !== eventId),
		],
	}));
};

// Which post, and the last part of its address on the site ("/nieuws/<slug>").
type PostPublication = {
	postId: number;
	slug: string;
};

const publishPost = async ({ postId, slug }: PostPublication): Promise<void> => {
	await getSupabase().rpc('publish_post', {
		target_post: postId,
		new_slug: slug,
	}).throwOnError();
};

// Publishes a post under its address: "Publiceren" in the post editor. publish_post() refuses an address another post
// already has, and books a paid partnership under "Geld › Inkomsten", so 'money' loads again with the posts.
export const usePublishPost = () => useSave({
	save: publishPost,
	success: 'Gepubliceerd. Hij staat op Nieuws en op Home.',
	// 23505: another post already has this address.
	failure: (error) => (hasErrorCode(error, '23505') ? 'Dit adres bestaat al. Pas de titel aan.' : 'De post is niet gepubliceerd. Probeer het nog eens.'),
	refresh: [postsQuery().queryKey, ['money']],
});
