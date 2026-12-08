// What: saves a post in "Inhoud › Posts" as you type: a change waits until the typing stops (SAVE_DELAY), then the post
// and its paid partnership are written, and the post on screen gets its new "opgeslagen" time. flushSave saves what
// still waits at once.
// Why: the post editor has no save button; the preview and publishing must read the post as it is on screen.
// Use: const { hasSaveFailed, scheduleSave, flushSave } = usePostAutosave(setPost); scheduleSave(nextPost, partnership);

'use client';

// 'use client' makes this hook also run in the browser: it uses React state and a timer.

import type { Dispatch, SetStateAction } from 'react';
import { useRef, useState } from 'react';

import { getSupabase } from '@/lib/supabase';

import type { PartnershipDraft, PostChange, PostRow } from '../_parts/PostSettings';

// How long after the last keystroke the post is saved.
const SAVE_DELAY = 800;

// The fields of a post that are saved, from the post as it is on screen.
const getSavedFields = (post: PostRow): PostChange => ({
	title: post.title,
	intro: post.intro,
	body: post.body,
	photo_path: post.photo_path,
	event_id: post.event_id,
	is_with_partner: post.is_with_partner,
	partner_name: post.partner_name,
	partner_line: post.partner_line,
	partner_button: post.partner_button,
	partner_url: post.partner_url,
	partner_logo_path: post.partner_logo_path,
	show_figures: post.show_figures,
	show_photos: post.show_photos,
	show_thanks: post.show_thanks,
	figures: post.figures,
	photo_paths: post.photo_paths,
	thanks_names: post.thanks_names,
});

export const usePostAutosave = (setPost: Dispatch<SetStateAction<PostRow | undefined>>) => {
	const [hasSaveFailed, setHasSaveFailed] = useState(false);
	// Refs, not state: the timer and the waiting post must survive a render without causing one.
	const saveTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
	const pending = useRef<{ post: PostRow; partnership: PartnershipDraft | null }>(undefined);

	// Saves the post, and the partnership when it is filled in (or removes it when it was switched off).
	const save = async (toSave: PostRow, partnershipToSave: PartnershipDraft | null) => {
		const supabase = getSupabase();
		const postResult = await supabase
			.from('posts')
			.update(getSavedFields(toSave))
			.eq('id', toSave.id)
			.select('updated_at')
			.single();
		let partnershipError = null;

		if (partnershipToSave === null) {
			partnershipError = (await supabase.from('post_partnerships').delete().eq('post_id', toSave.id)).error;
		} else if (partnershipToSave.amountCents > 0 && partnershipToSave.liveUntil) {
			partnershipError = (await supabase.from('post_partnerships').upsert({
				post_id: toSave.id,
				amount_cents: partnershipToSave.amountCents,
				live_until: partnershipToSave.liveUntil,
			})).error;
		}

		setHasSaveFailed(Boolean(postResult.error || partnershipError));

		if (postResult.data) {
			setPost((current) => (current
				? {
					...current,
					updated_at: postResult.data.updated_at,
				}
				: current));
		}
	};

	// Saves SAVE_DELAY after the last call; every new call starts the wait again.
	const scheduleSave = (nextPost: PostRow, nextPartnership: PartnershipDraft | null) => {
		pending.current = {
			post: nextPost,
			partnership: nextPartnership,
		};
		clearTimeout(saveTimer.current);
		saveTimer.current = setTimeout(() => {
			pending.current = undefined;
			save(nextPost, nextPartnership);
		}, SAVE_DELAY);
	};

	// Saves what still waits for its timer, before the preview or publishing reads the post.
	const flushSave = async () => {
		clearTimeout(saveTimer.current);

		if (pending.current) {
			const { post: waitingPost, partnership: waitingPartnership } = pending.current;

			pending.current = undefined;
			await save(waitingPost, waitingPartnership);
		}
	};

	return {
		hasSaveFailed,
		scheduleSave,
		flushSave,
	};
};
