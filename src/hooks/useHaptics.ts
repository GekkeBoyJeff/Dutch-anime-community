// What: a short vibration (on phones that support it) and a soft click sound, as feedback when something is tapped.
// Why: buttons, checkboxes, switches and the other controls all give the same feedback, from one shared engine.
// Use: const { playHaptic } = useHaptics(); then playHaptic() in a click handler, or playHaptic('success') for another
// feel.

'use client';

import { useCallback } from 'react';
import type { HapticInput } from 'web-haptics';
import { WebHaptics } from 'web-haptics';

// The package's `debug` option is what turns on its click sound (its only sound feature). Set this to
// false for silence.
const HAS_SOUND = true;

// One shared engine for the whole page. Browsers limit how many audio contexts a page may open, so an
// engine per component would start failing once enough controls had played a sound.
let engine: WebHaptics | null = null;

const getEngine = (): WebHaptics | null => {
	// There is no window while the page is rendered on the server.
	if (typeof window === 'undefined') {
		return null;
	}

	if (!engine) {
		engine = new WebHaptics({ debug: HAS_SOUND });
	}

	return engine;
};

// The pattern defaults to 'selection', the lightest one.
export const useHaptics = () => {
	const playHaptic = useCallback((pattern: HapticInput = 'selection') => {
		void getEngine()?.trigger(pattern);
	}, []);

	return { playHaptic };
};
