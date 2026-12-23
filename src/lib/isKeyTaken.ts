// What: whether a key press belongs to something else than a shortcut that listens to the whole window: a shortcut of
// the browser (with ⌘, Ctrl or Alt), a field, a dialog or a list that is open, or Enter on a focused button or link,
// which presses it.
// Why: in Anime Pictionary the stack (→ another anime, Enter picks it) and the round (Enter, PageDown or → ends it)
// listen to the whole window through useHotkey, so a host can use a keyboard or a presentation clicker; a key meant for
// the settings or a text field must never also swipe a card or end a round.
// Use: in a useHotkey handler, if (isKeyTaken(event)) { return false; } leaves the key to its owner.

// Where every key belongs to the control in focus.
const OWN_KEYS_SELECTOR = 'input, textarea, select, [role="dialog"], [role="listbox"]';

// Where Enter presses the control in focus.
const OWN_ENTER_SELECTOR = 'button, a';

export const isKeyTaken = (event: KeyboardEvent): boolean => {
	if (event.altKey || event.ctrlKey || event.metaKey) {
		return true;
	}

	const target = event.target instanceof Element ? event.target : null;

	if (target?.closest(OWN_KEYS_SELECTOR)) {
		return true;
	}

	return event.key === 'Enter' && Boolean(target?.closest(OWN_ENTER_SELECTOR));
};
