// What: saves a post in "Inhoud › Posts" as you type: a change waits until the typing stops (SAVE_DELAY), then the
// post and its paid partnership are saved (useSavePost). flushSave saves what still waits at once.
// Why: the post editor has no save button; the preview and publishing must read the post as it is on screen.
// Use: const { hasSaveFailed, scheduleSave, flushSave } = usePostAutosave(postId, own.id); scheduleSave(draft);

'use client';

// 'use client' makes this hook also run in the browser: it uses a timer.

import { useRef } from 'react';

import { useSavePost } from './useSavePost';
import type { PostDraft } from './useSavePost';

// How long after the last keystroke the post is saved.
const SAVE_DELAY = 800;

export const usePostAutosave = (postId: number, ownMemberId: number) => {
	const save = useSavePost(postId, ownMemberId);
	// Refs, not state: the timer and the waiting post must survive a render without causing one.
	const saveTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
	const pending = useRef<PostDraft>(undefined);

	// Saves SAVE_DELAY after the last call; every new call starts the wait again.
	const scheduleSave = (draft: PostDraft) => {
		pending.current = draft;
		clearTimeout(saveTimer.current);
		saveTimer.current = setTimeout(() => {
			pending.current = undefined;
			save.mutate(draft);
		}, SAVE_DELAY);
	};

	// Saves what still waits for its timer, before the preview or publishing reads the post.
	const flushSave = async () => {
		clearTimeout(saveTimer.current);

		if (!pending.current) {
			return;
		}

		const waiting = pending.current;

		pending.current = undefined;

		try {
			await save.mutateAsync(waiting);
		} catch {
			// A failed save shows in the line above the post (hasSaveFailed); the preview and publishing go on with the post
			// as it was saved last.
		}
	};

	return {
		hasSaveFailed: save.isError,
		scheduleSave,
		flushSave,
	};
};
