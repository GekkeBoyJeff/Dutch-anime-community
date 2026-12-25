// @vitest-environment jsdom
// Tests for useAutosave: the order of the saves of the page editor, the post editor and the survey editor, with a clock
// and saves the test answers by hand. A save in the wrong order or one too few loses what a member typed without
// anyone noticing.

import { act, createElement, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useAutosave } from './useAutosave';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

// One save the test answers: with the draft it got.
type SaveCall = {
	draft: string;
	resolve: () => void;
	reject: () => void;
};

const calls: SaveCall[] = [];

const save = (draft: string) => new Promise<void>((resolve, reject) => {
	calls.push({
		draft,
		resolve,
		reject: () => reject(new Error('refused')),
	});
});

const saved = () => calls.map((call) => call.draft);

// An editor with a draft: the test changes it, flushes, reads the hook and closes the editor.
const openEditor = (first: string | undefined) => {
	let setDraft: (draft: string) => void = () => undefined;
	const view: { current?: ReturnType<typeof useAutosave<string>> } = {};
	const Editor = () => {
		const [draft, set] = useState(first);

		setDraft = set;
		view.current = useAutosave(draft, save);

		return null;
	};
	const root = createRoot(document.createElement('div'));

	act(() => root.render(createElement(Editor)));

	return {
		read: () => view.current!,
		change: (draft: string) => act(() => setDraft(draft)),
		close: () => act(() => root.unmount()),
	};
};

const wait = (ms: number) => act(async () => {
	await vi.advanceTimersByTimeAsync(ms);
});

const answer = (index: number, isOk = true) => act(async () => {
	const call = calls[index];

	if (!call) {
		throw new Error(`There is no save ${index} to answer.`);
	}

	if (isOk) {
		call.resolve();
	} else {
		call.reject();
	}

	await vi.advanceTimersByTimeAsync(0);
});

beforeEach(() => {
	vi.useFakeTimers();
	calls.length = 0;
});

afterEach(() => {
	vi.useRealTimers();
});

describe('useAutosave', () => {
	it('saves a change once, 800 ms after it', async () => {
		const editor = openEditor('a');

		editor.change('b');
		await wait(799);
		expect(saved()).toEqual([]);
		await wait(1);
		expect(saved()).toEqual(['b']);
		expect(editor.read().isSaved).toBe(false);
		await answer(0);
		expect(editor.read().isSaved).toBe(true);
	});

	it('saves two quick changes as one save of the last, 800 ms after the last', async () => {
		const editor = openEditor('a');

		editor.change('b');
		await wait(500);
		editor.change('c');
		await wait(799);
		expect(saved()).toEqual([]);
		await wait(1);
		expect(saved()).toEqual(['c']);
	});

	it('saves nothing when a change goes back to what is saved', async () => {
		const editor = openEditor('a');

		editor.change('b');
		await wait(300);
		editor.change('a');
		await wait(1000);
		expect(saved()).toEqual([]);
	});

	it('saves nothing for the draft it opened with, nor while there is no draft', async () => {
		openEditor('a');
		openEditor(undefined);
		await wait(1000);
		expect(saved()).toEqual([]);
	});

	it('saves a change made while a save runs after that save, never at the same time', async () => {
		const editor = openEditor('a');

		editor.change('b');
		await wait(800);
		editor.change('c');
		await wait(800);
		expect(saved()).toEqual(['b']);
		await answer(0);
		expect(saved()).toEqual(['b', 'c']);
	});

	it('saves a change back to the draft saved before, made while a save of another one runs', async () => {
		const editor = openEditor('a');

		editor.change('b');
		await wait(800);
		editor.change('a');
		await wait(800);
		await answer(0);
		expect(saved()).toEqual(['b', 'a']);
		await answer(1);
		expect(editor.read().isSaved).toBe(true);
	});

	it('flushes with nothing waiting: no save, and the draft is saved', async () => {
		const editor = openEditor('a');
		let isSaved: boolean | undefined;

		await act(async () => {
			isSaved = await editor.read().flush();
		});
		expect(saved()).toEqual([]);
		expect(isSaved).toBe(true);
	});

	it('flushes a change that waits at once, and the wait then saves nothing more', async () => {
		const editor = openEditor('a');
		let isSaved: boolean | undefined;

		editor.change('b');
		await wait(300);
		act(() => {
			editor.read().flush().then((answered) => {
				isSaved = answered;
			});
		});
		await wait(0);
		expect(saved()).toEqual(['b']);
		await answer(0);
		expect(isSaved).toBe(true);
		await wait(1000);
		expect(saved()).toEqual(['b']);
	});

	it('flushes while a save runs by waiting for it, without saving the same draft again', async () => {
		const editor = openEditor('a');
		let isSaved: boolean | undefined;

		editor.change('b');
		await wait(800);
		act(() => {
			editor.read().flush().then((answered) => {
				isSaved = answered;
			});
		});
		await wait(0);
		expect(isSaved).toBeUndefined();
		await answer(0);
		expect(isSaved).toBe(true);
		expect(saved()).toEqual(['b']);
	});

	it('shows a failed save until a later save works, and that save carries the whole draft', async () => {
		const editor = openEditor('a');

		editor.change('b');
		await wait(800);
		await answer(0, false);
		expect(editor.read().hasSaveFailed).toBe(true);
		expect(editor.read().isSaved).toBe(false);

		let isSaved: boolean | undefined;

		act(() => {
			editor.read().flush().then((answered) => {
				isSaved = answered;
			});
		});
		await wait(0);
		await answer(1, false);
		expect(isSaved).toBe(false);

		editor.change('c');
		await wait(800);
		expect(editor.read().hasSaveFailed).toBe(true);
		await answer(2);
		expect(editor.read().hasSaveFailed).toBe(false);
		expect(saved()).toEqual(['b', 'b', 'c']);
	});

	it('saves a change that still waits when the editor closes', async () => {
		const editor = openEditor('a');

		editor.change('b');
		await wait(300);
		editor.close();
		await wait(499);
		expect(saved()).toEqual([]);
		await wait(1);
		expect(saved()).toEqual(['b']);
	});

	it('saves with the save of the last render, which does not push the wait back', async () => {
		let setVersion: (version: number) => void = () => undefined;
		let setDraft: (draft: string) => void = () => undefined;
		const Editor = () => {
			const [version, changeVersion] = useState(1);
			const [draft, changeDraft] = useState('a');

			setVersion = changeVersion;
			setDraft = changeDraft;
			useAutosave(draft, (toSave) => save(`${toSave} in version ${version}`));

			return null;
		};

		act(() => createRoot(document.createElement('div')).render(createElement(Editor)));
		act(() => setDraft('b'));
		await wait(400);
		act(() => setVersion(2));
		await wait(400);
		expect(saved()).toEqual(['b in version 2']);
	});

	it('takes a draft loaded again as saved', async () => {
		const editor = openEditor('a');

		act(() => editor.read().markSaved('b'));
		editor.change('b');
		await wait(1000);
		expect(saved()).toEqual([]);
		expect(editor.read().isSaved).toBe(true);
	});
});
