// What: adds an empty post of one kind, opens it in the post editor, and loads the posts again. A toast says when it
// failed.
// Why: "Nieuwe post" on "Inhoud › Posts" asks for the kind first; the post is then written in its editor.
// Use: const addPost = useAddPost(); addPost.mutate('news');

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';

import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';
import type { Database } from '@/types/database.types';

import { postsQuery } from './loadPosts';

export type PostKind = Database['public']['Enums']['post_kind'];

// Adds the post, and returns its id.
const addPost = async (kind: PostKind): Promise<number> => {
	const { data, error } = await getSupabase()
		.from('posts')
		.insert({ kind })
		.select('id')
		.single();

	if (error) {
		throw error;
	}

	return data.id;
};

export const useAddPost = () => {
	const queryClient = useQueryClient();
	const router = useRouter();

	return useMutation({
		mutationFn: addPost,
		onSuccess: (postId) => {
			router.push(`/dashboard/inhoud/posts/post/?id=${postId}`);

			return queryClient.invalidateQueries({ queryKey: postsQuery().queryKey });
		},
		onError: () => notify({
			title: 'De post is niet gemaakt. Probeer het nog eens.',
			type: 'error',
		}),
	});
};
