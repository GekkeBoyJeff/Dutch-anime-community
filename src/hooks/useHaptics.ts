// What: a short vibration, on phones that support it, as feedback when something is tapped.
// Why: buttons, checkboxes, switches and the other controls all give the same feedback, from one shared engine.
// Use: const { playHaptic } = useHaptics(); then playHaptic() in a click handler, or playHaptic('success') for another
// feel.

import { useCallback } from 'react';
import type { HapticInput } from 'web-haptics';
import { WebHaptics } from 'web-haptics';

// One shared engine for the whole page. On an iPhone, which cannot vibrate from a web page, the engine adds a hidden
// switch to the page and clicks it (the phone ticks on a switch). An engine per component would add a switch per
// control.
let engine: WebHaptics | null = null;

const getEngine = (): WebHaptics | null => {
	// There is no window while the page is rendered on the server.
	if (typeof window === 'undefined') {
		return null;
	}

	if (!engine) {
		engine = new WebHaptics();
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
