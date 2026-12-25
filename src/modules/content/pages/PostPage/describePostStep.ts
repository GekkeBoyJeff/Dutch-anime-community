// Where a post stands and what keeps it from being published, in the words of its editor.

import { formatDate } from '@/lib/formatDates';
import type { TagProps } from '@/materials/basics/Tag/Tag';
import type { PostDraft } from '@/modules/content/data/posts';
import type { Tables } from '@/types/database.types';

// Where a post stands in its editor, as a tag with a dot: "Concept", "Live" or "Offline". The status card beside the
// post and the line above it on a phone say it the same way.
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

// Where a post stands, in one line above the post below the desktop width, where the settings with the status card are
// in a sheet: the step, and for a draft when it was saved ("Concept · opgeslagen om 10:42").
export const formatPostStepLine = (post: Tables<'posts'>): string => {
	const step = getPostStep(post);

	return post.status === 'draft' ? `${step.value} · opgeslagen om ${formatDate(post.updated_at, 'time')}` : step.value;
};

// What keeps a post from being published, or nothing: a photo, a title and a short description, and for a paid
// partnership its amount and last day. "Publiceren" says it before the dialog opens, instead of the database refusing.
export const findPostPublishProblem = ({ post, partnership }: PostDraft): string | undefined => {
	if (!post.photo_path || !post.title.trim() || !post.intro.trim()) {
		return 'Een post heeft een foto, een titel en een korte beschrijving nodig.';
	}

	if (partnership !== null && (partnership.amountCents === 0 || !partnership.liveUntil)) {
		return 'Vul het bedrag en de laatste dag van de samenwerking in.';
	}

	return undefined;
};
