// What: publishes a post under its address through publish_post(), goes back to "Inhoud › Posts", and loads the posts
// and Geld again. A toast says whether it worked.
// Why: "Publiceren" in the post editor; its dialog only asks. publish_post() sets the address, the date and who wrote
// it ("Geschreven door"), refuses an address another post already has, and books a paid partnership under
// "Geld › Inkomsten".
// Use: const publish = usePublishPost(); publish.mutate({ postId, slug });

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';

import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';

import { postsQuery } from '../../_data/loadPosts';

// Which post, and the last part of its address on the site ("/nieuws/<slug>").
type PostPublication = {
	postId: number;
	slug: string;
};

const publishPost = async ({ postId, slug }: PostPublication): Promise<void> => {
	const { error } = await getSupabase().rpc('publish_post', {
		target_post: postId,
		new_slug: slug,
	});

	if (error) {
		throw error;
	}
};

export const usePublishPost = () => {
	const queryClient = useQueryClient();
	const router = useRouter();

	return useMutation({
		mutationFn: publishPost,
		onSuccess: () => {
			notify({ title: 'Gepubliceerd. Hij staat op Nieuws en op Home.' });
			router.push('/dashboard/inhoud/posts/');

			return Promise.all([
				queryClient.invalidateQueries({ queryKey: postsQuery().queryKey }),
				queryClient.invalidateQueries({ queryKey: ['money'] }),
			]);
		},
		// 23505: another post already has this address.
		onError: (error) => notify({
			title: 'code' in error && error.code === '23505' ? 'Dit adres bestaat al. Pas de titel aan.' : 'De post is niet gepubliceerd. Probeer het nog eens.',
			type: 'error',
		}),
	});
};
