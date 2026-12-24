// What: where a post stands in its editor, as a tag with a dot: "Concept", "Live" or "Offline".
// Why: the status card beside the post and the line above it on a phone say it the same way.
// Use: <Tag {...getPostStep(post)} />

import type { TagProps } from '@/materials/basics/Tag/Tag';
import type { Tables } from '@/types/database.types';

export const getPostStep = (post: Tables<'posts'>): TagProps => {
	if (post.status === 'published') {
		return {
			value: 'Live',
			tone: 'good',
		};
	}

	if (post.status === 'ended') {
		return {
			value: 'Offline',
			tone: 'expired',
		};
	}

	return {
		value: 'Concept',
		tone: 'expired',
	};
};
