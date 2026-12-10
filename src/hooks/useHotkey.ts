// What: runs `handler` when a keyboard shortcut is pressed anywhere on the page, for as long as the component is
// mounted. Write the shortcut as 'mod' (Cmd on a Mac, Ctrl elsewhere), 'shift', 'alt' and the key, joined by '+'.
// Why: one keydown listener on the window serves every shortcut, and a shortcut has one handler at a time (from the
// component that registered it last), so two parts of the dashboard never both react to the same keys.
// Use: useHotkey('mod+k', handleToggle); with `handleToggle` from useCallback, so it is not registered again on every
// render.

'use client';

import { useEffect } from 'react';

type HotkeyHandler = (event: KeyboardEvent) => void;

// Every registered shortcut, by its chord ('mod+k'), with the handler of the component that registered it last.
const handlers = new Map<string, HotkeyHandler>();
let isListening = false;

// Writes a key press the way shortcuts are written, e.g. 'mod+shift+k'. 'mod' is Cmd on a Mac and
// Ctrl elsewhere.
const formatShortcut = (event: KeyboardEvent): string => {
	const parts: string[] = [];

	if (event.metaKey || event.ctrlKey) {
		parts.push('mod');
	}

	if (event.shiftKey) {
		parts.push('shift');
	}

	if (event.altKey) {
		parts.push('alt');
	}

	parts.push(event.key.toLowerCase());

	return parts.join('+');
};

const handleKeydown = (event: KeyboardEvent) => {
	const handler = handlers.get(formatShortcut(event));

	if (!handler) {
		return;
	}

	// Stops whatever the browser itself would do with the same keys.
	event.preventDefault();
	handler(event);
};

export const useHotkey = (shortcut: string, handler: HotkeyHandler) => {
	useEffect(() => {
		const chord = shortcut.toLowerCase();

		handlers.set(chord, handler);

		if (!isListening) {
			window.addEventListener('keydown', handleKeydown);
			isListening = true;
		}

		// The cleanup runs when the component goes away or the shortcut changes. The one window listener stays: it
		// does nothing for a chord without a handler.
		return () => {
			handlers.delete(chord);
		};
	}, [shortcut, handler]);
};
