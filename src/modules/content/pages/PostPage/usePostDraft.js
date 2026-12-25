// A post in its editor as it is on screen: what the member typed over the loaded post and its partnership, in one draft.

import { useState } from 'react';

import type { LoadedPost, PartnershipDraft, PostDraft, PostDraftToSave } from '@/modules/content/data/posts';
import type { Tables, TablesUpdate } from '@/types/database.types';

export const usePostDraft = (start: LoadedPost | undefined) => {
	// What the member typed, with the partnership their screen showed when they began: undefined until they change
	// something.
	const [draft, setDraft] = useState<PostDraftToSave>();

	// The post as it is on screen: the draft, over the loaded post. The time it was saved last always comes from the
	// loaded post, because every save puts it there.
	const getEditedPost = (loaded: LoadedPost): PostDraft => (draft
		? {
			...draft,
			post: {
				...draft.post,
				updated_at: loaded.post.updated_at,
			},
		}
		: {
			post: loaded.post,
			partnership: loaded.partnership,
		});

	const edited = start && getEditedPost(start);

	// Each change goes over what the change before it left, also within one click: "Van DAC" switches the partner and the
	// paid partnership off with two changes, and both stay.
	const changeDraft = (change: (current: PostDraftToSave) => PostDraftToSave) => {
		if (!start) {
			return;
		}

		setDraft((current) => change(current ?? {
			post: start.post,
			partnership: start.partnership,
			openedPartnership: start.partnership,
		}));
	};

	const handleChangePost = (change: TablesUpdate<'posts'>) => changeDraft((current) => ({
		...current,
		post: {
			...current.post,
			...change,
		} as Tables<'posts'>,
	}));

	const handleChangePartnership = (partnership: PartnershipDraft | null) => changeDraft((current) => ({
		...current,
		partnership,
	}));

	return {
		draft,
		edited,
		getEditedPost,
		handleChangePost,
		handleChangePartnership,
	};
};
