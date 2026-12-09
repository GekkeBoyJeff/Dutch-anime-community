// What: saves a post as its editor holds it: its fields, and its paid partnership (saved once both the amount and the
// last day are filled in, removed when it is switched off). Its answer is the post's new updated_at, which goes into
// the cache of postQuery, so "Concept · opgeslagen 14:02" follows without loading the post again; the list of posts
// loads again when it opens next.
// Why: the post editor has no save button: usePostAutosave saves after every pause in typing, so loading the whole post
// again after each save would be wasted. A failed save shows as a line above the post, not as a toast.
// Use: const save = useSavePost(postId, own.id); save.mutate({ post, partnership });

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getSupabase } from '@/lib/supabase';

import { postsQuery } from '../../_data/loadPosts';
import type { PartnershipDraft, PostChange, PostRow } from '../_parts/PostSettings';

import { postQuery } from './loadPost';

// The post as its editor holds it: what is typed, over the loaded post.
export type PostDraft = {
	post: PostRow;
	// The paid partnership, or null when it is off.
	partnership: PartnershipDraft | null;
};

// The fields of a post that are saved, from the post as it is on screen.
const getSavedFields = (post: PostRow): PostChange => ({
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
		const { error } = await partnerships.delete().eq('post_id', postId);

		if (error) {
			throw error;
		}

		return;
	}

	if (partnership.amountCents === 0 || !partnership.liveUntil) {
		return;
	}

	const { error } = await partnerships.upsert({
		post_id: postId,
		amount_cents: partnership.amountCents,
		live_until: partnership.liveUntil,
	});

	if (error) {
		throw error;
	}
};

// Saves the post and its partnership, and returns the moment the post was saved.
const savePost = async ({ post, partnership }: PostDraft): Promise<string> => {
	const { data, error } = await getSupabase()
		.from('posts')
		.update(getSavedFields(post))
		.eq('id', post.id)
		.select('updated_at')
		.single();

	if (error) {
		throw error;
	}

	await savePartnership(post.id, partnership);

	return data.updated_at;
};

export const useSavePost = (postId: number, ownMemberId: number) => {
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
