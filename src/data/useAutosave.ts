import { useCallback, useEffect, useRef, useState } from 'react';

// How long after the last change a draft is saved, so typing a word is one save and not one per letter.
const AUTOSAVE_DELAY = 800;

// Saves an editor's draft by itself: a moment after the last change, and only when it differs from what is saved, one
// save after the other, so an older one never lands after a newer one. A failed save shows as hasSaveFailed, not as a
// toast, until a later save works; flush saves what still waits at once and says whether the draft is saved. The
// draft the editor opens with counts as saved, and undefined means nothing is typed yet.
export const useAutosave = <TDraft>(draft: TDraft | undefined, save: (draft: TDraft) => Promise<void>) => {
	// The draft as the database holds it, as JSON: in a ref for the saves waiting in line, in state for isSaved.
	const savedText = useRef(JSON.stringify(draft));
	const [shownSavedText, setShownSavedText] = useState(() => JSON.stringify(draft));
	const [hasSaveFailed, setHasSaveFailed] = useState(false);
	const saving = useRef<Promise<void>>(Promise.resolve());
	const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
	// The save of the last render, so a new save function on every render does not push the wait back.
	const latestSave = useRef(save);

	useEffect(() => {
		latestSave.current = save;
	});

	const queueSave = useCallback((toSave: TDraft) => {
		saving.current = saving.current.then(async () => {
			const text = JSON.stringify(toSave);

			if (text === savedText.current) {
				return;
			}

			try {
				await latestSave.current(toSave);
				savedText.current = text;
				setShownSavedText(text);
				setHasSaveFailed(false);
			} catch {
				setHasSaveFailed(true);
			}
		});
	}, []);

	// No cleanup that stops the wait: a change that still waits when the editor closes is saved all the same. Whether it
	// differs from what is saved is asked in the line, not here: a change back while another save runs must still save.
	useEffect(() => {
		clearTimeout(timer.current);

		if (draft !== undefined) {
			timer.current = setTimeout(() => queueSave(draft), AUTOSAVE_DELAY);
		}
	}, [draft, queueSave]);

	const flush = async (): Promise<boolean> => {
		if (draft !== undefined) {
			queueSave(draft);
		}

		await saving.current;

		return JSON.stringify(draft) === savedText.current;
	};

	// After the editor loaded the draft again from the database: this is what the database holds now.
	const markSaved = (loaded: TDraft) => {
		savedText.current = JSON.stringify(loaded);
		setShownSavedText(savedText.current);
	};

	return {
		isSaved: JSON.stringify(draft) === shownSavedText,
		hasSaveFailed,
		flush,
		markSaved,
	};
};
