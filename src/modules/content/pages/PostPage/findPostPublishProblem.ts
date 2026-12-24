// What: what keeps a post from being published, or nothing: a photo, a title and a short description, and for a paid
// partnership its amount and last day.
// Why: "Publiceren" says it before the dialog opens, instead of the database refusing.
// Use: const problem = findPostPublishProblem(edited);

import type { PostDraft } from '@/modules/content/data/posts';

export const findPostPublishProblem = ({ post, partnership }: PostDraft): string | undefined => {
	if (!post.photo_path || !post.title.trim() || !post.intro.trim()) {
		return 'Een post heeft een foto, een titel en een korte beschrijving nodig.';
	}

	if (partnership !== null && (partnership.amountCents === 0 || !partnership.liveUntil)) {
		return 'Vul het bedrag en de laatste dag van de samenwerking in.';
	}

	return undefined;
};
