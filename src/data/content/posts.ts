// The posts of "Inhoud › Posts": the list, one post in its editor, adding, saving as you type and publishing. The
// editors read and write every post (RLS); publish_post() sets the address, the date and who wrote it.

import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import type { QueryClient } from '@tanstack/react-query';
import { useRef } from 'react';

import { loadContentPeople } from '@/data/content/contentPeople';
import type { ContentPerson } from '@/data/content/contentPeople';
import { loadStaff } from '@/data/content/thanks';
import { eventChoicesQuery } from '@/data/events/eventChoices';
import { getSupabase } from '@/data/supabase';
import { useSave } from '@/data/useSave';
import { formatDate, formatWhen, getDutchDay } from '@/lib/formatDates';
import type { TagProps } from '@/materials/basics/Tag/Tag';
import type { EventOption, PartnershipDraft } from '@/materials/dashboard/content/PostSettings/PostSettings';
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
			date: formatWhen(post.published_at ?? post.updated_at, 'dayTime'),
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

// Everything the editor starts with.
export type LoadedPost = {
	post: Tables<'posts'>;
	partnership: PartnershipDraft | null;
	events: EventOption[];
	author?: ContentPerson;
	// The staff of a thank-you post's event, so a name that is switched off still shows.
	staff: ContentPerson[];
};

// An event as a choice: its name and its days ("Dutch Comic Con winter · 21 en 22 nov").
const formatEventLabel = (name: string, startsAt: string, endsAt: string | null): string => {
	const start = new Date(startsAt);
	const end = endsAt ? new Date(endsAt) : start;
	const startDay = formatDate(start, 'shortDay');

	if (getDutchDay(start) === getDutchDay(end)) {
		return `${name} · ${startDay}`;
	}

	return `${name} · ${formatDate(start, 'dayNumber')} en ${formatDate(end, 'shortDay')}`;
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
	let staff: ContentPerson[] = [];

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
		events: events.map((event) => ({
			id: event.id,
			name: event.name,
			label: formatEventLabel(event.name, event.starts_at, event.ends_at),
		})),
		author: people.get(authorId),
		staff,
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

// The fields of a post that are saved, from the post as it is on screen.
const getSavedFields = (post: Tables<'posts'>): TablesUpdate<'posts'> => ({
	title: post.title,
	intro: post.intro,
	body: post.body,
	photo_path: post.photo_path,
	event_id: post.event_id,
	is_with_partner: post.is_with_partner,
	partner_name: post.partner_name,
	partner_line: post.partner_line,
	partner_button: post.partner_button,
	partner_url: post.partner_url,
	partner_logo_path: post.partner_logo_path,
	show_figures: post.show_figures,
	show_photos: post.show_photos,
	show_thanks: post.show_thanks,
	figures: post.figures,
	photo_paths: post.photo_paths,
	thanks_names: post.thanks_names,
});

// Saves the partnership when it is filled in, or removes it when it was switched off; one half filled in waits.
const savePartnership = async (postId: number, partnership: PartnershipDraft | null): Promise<void> => {
	const partnerships = getSupabase().from('post_partnerships');

	if (partnership === null) {
		await partnerships.delete().eq('post_id', postId).throwOnError();

		return;
	}

	if (partnership.amountCents === 0 || !partnership.liveUntil) {
		return;
	}

	await partnerships.upsert({
		post_id: postId,
		amount_cents: partnership.amountCents,
		live_until: partnership.liveUntil,
	}).throwOnError();
};

// Saves the post and its partnership, and returns the moment the post was saved.
const savePost = async ({ post, partnership }: PostDraft): Promise<string> => {
	const { data } = await getSupabase()
		.from('posts')
		.update(getSavedFields(post))
		.eq('id', post.id)
		.select('updated_at')
		.single()
		.throwOnError();

	await savePartnership(post.id, partnership);

	return data.updated_at;
};

// Saves a post as its editor holds it, with its paid partnership: usePostAutosave calls it after every pause in typing.
// Its answer, the post's new updated_at, goes into the post's cache, so "Concept · opgeslagen 14:02" follows without
// loading the post again; only the list loads again. A failed save shows as a line above the post, not as a toast.
const useSavePost = (postId: number, ownMemberId: number) => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: savePost,
		onSuccess: (updatedAt) => {
			queryClient.setQueryData(postQuery(postId, ownMemberId).queryKey, (loaded) => loaded && {
				...loaded,
				post: {
					...loaded.post,
					updated_at: updatedAt,
				},
			});

			// Only the list (exact), not this post, which the editor holds.
			return queryClient.invalidateQueries({
				queryKey: postsQuery().queryKey,
				exact: true,
			});
		},
	});
};

// How long after the last keystroke the post is saved.
const SAVE_DELAY = 800;

// Saves a post as you type: a change waits until the typing stops (SAVE_DELAY), then useSavePost saves it. The editor
// has no save button, and the preview and publishing must read the post as it is on screen, so flushSave saves what
// still waits at once.
export const usePostAutosave = (postId: number, ownMemberId: number) => {
	const save = useSavePost(postId, ownMemberId);
	// Refs, not state: the timer and the waiting post must survive a render without causing one.
	const saveTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
	const pending = useRef<PostDraft>(undefined);

	// Saves SAVE_DELAY after the last call; every new call starts the wait again.
	const scheduleSave = (draft: PostDraft) => {
		pending.current = draft;
		clearTimeout(saveTimer.current);
		saveTimer.current = setTimeout(() => {
			pending.current = undefined;
			save.mutate(draft);
		}, SAVE_DELAY);
	};

	// Saves what still waits for its timer, before the preview or publishing reads the post.
	const flushSave = async () => {
		clearTimeout(saveTimer.current);

		if (!pending.current) {
			return;
		}

		const waiting = pending.current;

		pending.current = undefined;

		try {
			await save.mutateAsync(waiting);
		} catch {
			// A failed save shows in the line above the post (hasSaveFailed); the preview and publishing go on with the post
			// as it was saved last.
		}
	};

	return {
		hasSaveFailed: save.isError,
		scheduleSave,
		flushSave,
	};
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
	failure: (error) => ('code' in error && error.code === '23505' ? 'Dit adres bestaat al. Pas de titel aan.' : 'De post is niet gepubliceerd. Probeer het nog eens.'),
	refresh: [postsQuery().queryKey, ['money']],
});
