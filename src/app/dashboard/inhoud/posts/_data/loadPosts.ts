// What: loads every post, newest change first, as the rows of "Inhoud › Posts": its title, its kind as the dashboard
// says it ("Nieuws · samenwerking"; the word "betaald" stays out of lists), its status and its date, as a query.
// Why: the list shows them, and a row opens the post.
// Use: const posts = useQuery(postsQuery());

import { queryOptions } from '@tanstack/react-query';

import { formatWhen } from '@/lib/formatWhen';
import { getSupabase } from '@/lib/supabase';
import type { TagProps } from '@/materials/basics/Tag/Tag';

// One post as the list shows it.
type PostListRow = {
	id: number;
	title: string;
	kind: string;
	status: TagProps;
	date: string;
};

// The day a partnership post goes offline, for "Live tot 12 dec".
const DAY_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	day: 'numeric',
	month: 'short',
});

const loadPosts = async (): Promise<PostListRow[]> => {
	const { data, error } = await getSupabase()
		.from('posts')
		.select('id, kind, status, title, is_with_partner, updated_at, published_at, post_partnerships (live_until)')
		.order('updated_at', { ascending: false });

	if (error) {
		throw error;
	}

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
				value: partnership ? `Live tot ${DAY_FORMAT.format(new Date(partnership.live_until)).replace('.', '')}` : 'Live',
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
			title: post.title || 'Zonder titel',
			kind,
			status,
			date: formatWhen(post.published_at ?? post.updated_at),
		};
	});
};

// The posts under the key ['content', 'posts'], inside which each post has its own key, so publishing one loads the
// list again too.
export const postsQuery = () => queryOptions({
	queryKey: ['content', 'posts'],
	queryFn: loadPosts,
});
