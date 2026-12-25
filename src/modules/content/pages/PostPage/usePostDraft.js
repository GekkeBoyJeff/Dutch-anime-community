// A post in its editor as it is on screen: what the member typed over the loaded post and its partnership, in one draft.

import { useState } from 'react';

export const usePostDraft = (start) => {
	// What the member typed, with the partnership their screen showed when they began: undefined until they change
	// something.
	const [draft, setDraft] = useState();

	// The post as it is on screen: the draft, over the loaded post. The time it was saved last always comes from the
	// loaded post, because every save puts it there.
	const getEditedPost = (loaded) => (draft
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
	const changeDraft = (change) => {
		if (!start) {
			return;
		}

		setDraft((current) => change(current ?? {
			post: start.post,
			partnership: start.partnership,
			openedPartnership: start.partnership,
		}));
	};

	const handleChangePost = (change) => changeDraft((current) => ({
		...current,
		post: {
			...current.post,
			...change,
		},
	}));

	const handleChangePartnership = (partnership) => changeDraft((current) => ({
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
