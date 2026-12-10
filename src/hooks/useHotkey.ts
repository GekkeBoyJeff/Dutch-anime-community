// What: runs `handler` when one of its keyboard shortcuts is pressed anywhere on the page, for as long as the component
// is mounted. Write a shortcut as 'mod' (Cmd on a Mac, Ctrl elsewhere), 'shift', 'alt' and the key as the browser names
// it in lower case ('enter', 'pagedown', 'arrowright', 'escape'), joined by '+'.
// Why: one keydown listener on the window serves every key the dashboard handles: the search (⌘K), the page editor's
// keys (also those the preview in its frame passes on), and Anime Pictionary's keys for a keyboard or a clicker. A key
// may have several handlers, newest first: a handler that returns false says "not mine", and the next one gets the key;
// any other handler takes it, and the browser leaves out its own meaning of it. A handler registered with `override`
// sets the older ones of its keys aside while it is mounted.
// Use: useHotkey('mod+k', handleToggle);
//      useHotkey(['enter', 'pagedown'], handleNextKey); // handleNextKey returns false for a key that is not its own
//      useHotkey('escape', handleClose, { override: true });

'use client';

import { useEffect, useEffectEvent } from 'react';

// False when the key is not this handler's, so an older handler of the same key gets it; anything else takes it.
type HotkeyHandler = (event: KeyboardEvent) => boolean | void;

type HotkeyOptions = {
	// Sets every older handler of the same shortcuts aside while this one is mounted, also for a key this one leaves.
	// Defaults to false.
	override?: boolean;
};

// One handler of one or more shortcuts.
type Registration = {
	handler: HotkeyHandler;
	isOverride: boolean;
};

// Every registered shortcut, by its chord ('mod+k'), with its handlers, newest first.
const registrations = new Map<string, Registration[]>();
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

// Offers the key to the handlers of its chord, newest first, until one takes it or an override stops the walk. It walks
// a copy, so a handler that mounts or unmounts another one does not change the walk it is part of.
const handleKeydown = (event: KeyboardEvent) => {
	const stack = [...registrations.get(formatShortcut(event)) ?? []];

	for (const registration of stack) {
		if (registration.handler(event) !== false) {
			// Stops whatever the browser itself would do with the same keys.
			event.preventDefault();

			return;
		}

		if (registration.isOverride) {
			return;
		}
	}
};

export const useHotkey = (shortcut: string | string[], handler: HotkeyHandler, { override = false }: HotkeyOptions = {}) => {
	// An effect event always calls the handler of the latest render, so the registration keeps its place on the stack
	// instead of being added again, as the newest, on every render.
	const handleKey = useEffectEvent((event: KeyboardEvent) => handler(event));
	const chords = (Array.isArray(shortcut) ? shortcut : [shortcut]).map((chord) => chord.toLowerCase()).join(' ');

	useEffect(() => {
		const registration: Registration = {
			handler: (event) => handleKey(event),
			isOverride: override,
		};
		const chordList = chords.split(' ');

		for (const chord of chordList) {
			registrations.set(chord, [registration, ...registrations.get(chord) ?? []]);
		}

		if (!isListening) {
			window.addEventListener('keydown', handleKeydown);
			isListening = true;
		}

		// The cleanup runs when the component goes away or its shortcuts change. The one window listener stays: it does
		// nothing for a chord without a handler.
		return () => {
			for (const chord of chordList) {
				registrations.set(chord, (registrations.get(chord) ?? []).filter((entry) => entry !== registration));
			}
		};
	}, [chords, override]);
};
