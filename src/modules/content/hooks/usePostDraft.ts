// What: a post in its editor as it is on screen: what the member typed over the loaded post and its partnership, and the
// changes, each saved once the typing stops.
// Why: two drafts, because "Van DAC" (PostSettings) changes the post and the partnership in one click through two
// handlers: with one draft, the second handler would write over the first change.
// Use: const { edited, getEditedPost, handleChangePost, handleChangePartnership } = usePostDraft(start, scheduleSave);

import { useState } from 'react';

import type { PartnershipDraft } from '@/modules/content/components/PostSettings/PostSettings';
import type { LoadedPost, PostDraft } from '@/modules/content/data/posts';
import type { Tables, TablesUpdate } from '@/types/database.types';

export const usePostDraft = (start: LoadedPost | undefined, scheduleSave: (draft: PostDraft) => void) => {
	// What the member typed: undefined until they change it.
	const [postDraft, setPostDraft] = useState<Tables<'posts'>>();
	const [partnershipDraft, setPartnershipDraft] = useState<PartnershipDraft | null>();

	// The post as it is on screen: what the member typed, over the loaded post. The time it was saved last always comes
	// from the loaded post, because every save puts it there.
	const getEditedPost = (loaded: LoadedPost): PostDraft => ({
		post: postDraft
			? {
				...postDraft,
				updated_at: loaded.post.updated_at,
			}
			: loaded.post,
		partnership: partnershipDraft === undefined ? loaded.partnership : partnershipDraft,
	});

	const edited = start && getEditedPost(start);

	// Every change goes into the draft, over the post as it is on screen, and is saved once the typing stops.
	const handleChangePost = (change: TablesUpdate<'posts'>) => {
		if (!edited) {
			return;
		}

		const nextPost = {
			...edited.post,
			...change,
		} as Tables<'posts'>;

		setPostDraft(nextPost);
		scheduleSave({
			post: nextPost,
			partnership: edited.partnership,
		});
	};

	const handleChangePartnership = (partnership: PartnershipDraft | null) => {
		if (!edited) {
			return;
		}

		setPartnershipDraft(partnership);
		scheduleSave({
			post: edited.post,
			partnership,
		});
	};

	return {
		edited,
		getEditedPost,
		handleChangePost,
		handleChangePartnership,
	};
};
