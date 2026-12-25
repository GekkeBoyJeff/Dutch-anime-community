// What: undo and redo for the page editor (the arrows in its bar): the value now, and every change as a step back.
// Typing in one field is one step, not one per letter: a change with the same group as the step before, within a
// second, replaces that step.
// Why: the editor keeps the whole page draft as one value, so one history covers every block, field and setting.
// Use: const history = useEditHistory<PageDraft>(getOpenedDraft(page));
// history.change((draft) => ({ ...draft, blocks: update(draft.blocks) }), group); then history.undo().

import { useCallback, useState } from 'react';

type History<Value> = {
	past: Value[];
	present: Value;
	future: Value[];
	// The group of the last step ("<block id>:title") and when it was made, to fold typing into one step.
	group?: string;
	changedAt: number;
};

// How long after the last letter typing in the same field still belongs to the same step.
const GROUP_TIME = 1000;

// How many steps back undo goes.
const MAX_STEPS = 100;

export const useEditHistory = <Value>(initial: Value) => {
	const [history, setHistory] = useState<History<Value>>({
		past: [],
		present: initial,
		future: [],
		changedAt: 0,
	});

	// Makes a change, from the value as it is at that moment (a toast's Ongedaan maken can run after more changes). Give
	// the same group for changes that belong together, such as the letters typed in one field.
	// useCallback keeps a function the same between renders. These only set state from the state before, so they
	// never need a new one, and an effect can depend on them without running again.
	const change = useCallback((update: (value: Value) => Value, group?: string) => {
		setHistory((current) => {
			const now = Date.now();
			const next = update(current.present);
			const isSameStep = group !== undefined && group === current.group && now - current.changedAt < GROUP_TIME;

			return {
				past: isSameStep ? current.past : [...current.past, current.present].slice(-MAX_STEPS),
				present: next,
				future: [],
				group,
				changedAt: now,
			};
		});
	}, []);

	const undo = useCallback(() => {
		setHistory((current) => {
			const previous = current.past.at(-1);

			if (previous === undefined) {
				return current;
			}

			return {
				past: current.past.slice(0, -1),
				present: previous,
				future: [current.present, ...current.future],
				changedAt: 0,
			};
		});
	}, []);

	const redo = useCallback(() => {
		setHistory((current) => {
			const next = current.future[0];

			if (next === undefined) {
				return current;
			}

			return {
				past: [...current.past, current.present],
				present: next,
				future: current.future.slice(1),
				changedAt: 0,
			};
		});
	}, []);

	// Starts again from a value without steps back, such as the page just loaded.
	const reset = useCallback((value: Value) => {
		setHistory({
			past: [],
			present: value,
			future: [],
			changedAt: 0,
		});
	}, []);

	return {
		value: history.present,
		// The values undo and redo would go to, to see before what they change.
		previousValue: history.past.at(-1),
		// Every value before this one, oldest first, to find what something was before a change broke it.
		pastValues: history.past,
		nextValue: history.future[0],
		canUndo: history.past.length > 0,
		canRedo: history.future.length > 0,
		change,
		undo,
		redo,
		reset,
	};
};
