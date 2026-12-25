// @vitest-environment jsdom
// Tests for useSave and useSaveSwitch: what someone is told when a save worked but its data did not load again,
// because a part on screen then keeps the data from before the save, and someone who is not told may enter a cost or a
// shift twice.

import { QueryClientProvider, useQueries, useQueryClient } from '@tanstack/react-query';
import type { QueryKey } from '@tanstack/react-query';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { createQueryClient } from './createQueryClient';
import { useSave, useSaveSwitch } from './useSave';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

// Every toast, in the order it was shown.
const notify = vi.hoisted(() => vi.fn());

vi.mock('@/lib/notify', () => ({ notify }));

const told = () => notify.mock.calls.map(([toast]) => toast);

// The toast that says what is on screen is not up to date.
const NOT_UPDATED = {
	type: 'error',
	title: 'Gelukt, maar wat je ziet is niet bijgewerkt. Open de pagina opnieuw.',
};

// A load the database could not answer.
const FAILS = new Error('The load failed.');

// A query a part on screen shows: what it gives each time it loads, in order. FAILS makes that load fail; a promise
// waits until the test answers it.
type ShownQuery = {
	queryKey: QueryKey;
	answers: (string | Error | Promise<string>)[];
};

const roots: Root[] = [];

// Draws a screen with these queries and a hook that saves, and waits until the queries have loaded the first time.
const openScreen = async <TSave,>(shown: ShownQuery[], useHook: () => TSave) => {
	const queryClient = createQueryClient();
	const view: { current?: TSave } = {};
	const Screen = () => {
		useQueries({
			queries: shown.map(({ queryKey, answers }) => ({
				queryKey,
				queryFn: async () => {
					const answer = answers.shift();

					if (answer === undefined) {
						throw new Error(`${JSON.stringify(queryKey)} loaded once more than the test expected.`);
					}

					if (answer instanceof Error) {
						throw answer;
					}

					return answer;
				},
			})),
		});
		view.current = useHook();

		return null;
	};
	const root = createRoot(document.createElement('div'));

	roots.push(root);
	act(() => root.render(createElement(QueryClientProvider, { client: queryClient }, createElement(Screen))));
	await act(() => vi.waitFor(() => expect(shown.map(({ queryKey }) => queryClient.getQueryData(queryKey))).not.toContain(undefined)));

	return {
		queryClient,
		read: () => view.current!,
	};
};

beforeEach(() => {
	notify.mockClear();
});

afterEach(() => {
	act(() => {
		for (const root of roots.splice(0)) {
			root.unmount();
		}
	});
});

describe('a save', () => {
	const save = async () => undefined;

	test('whose data loads again shows only its own toast', async () => {
		const screen = await openScreen([{ queryKey: ['events', 1, 'costs'], answers: ['old', 'new'] }], () => useSave({
			save,
			success: 'Opgeslagen.',
			refresh: [['events']],
		}));

		await act(() => screen.read().mutateAsync());
		expect(told()).toEqual([{ title: 'Opgeslagen.' }]);
		expect(screen.queryClient.getQueryData(['events', 1, 'costs'])).toBe('new');
	});

	test('whose data does not load again says so after its own toast, and the old data stays', async () => {
		const screen = await openScreen([{ queryKey: ['events', 1, 'costs'], answers: ['old', FAILS] }], () => useSave({
			save,
			success: 'Opgeslagen.',
			refresh: [['events']],
		}));

		await act(() => screen.read().mutateAsync());
		expect(told()).toEqual([{ title: 'Opgeslagen.' }, NOT_UPDATED]);
		expect(screen.queryClient.getQueryData(['events', 1, 'costs'])).toBe('old');
		expect(screen.queryClient.getMutationCache().getAll().map((mutation) => mutation.state.status)).toEqual(['success']);
	});

	test('says it once when the data of two keys does not load again', async () => {
		const screen = await openScreen([
			{ queryKey: ['events', 1, 'costs'], answers: ['old', FAILS] },
			{ queryKey: ['money', 'people'], answers: ['old', FAILS] },
		], () => useSave({
			save,
			success: 'Opgeslagen.',
			refresh: [['events'], ['money']],
		}));

		await act(() => screen.read().mutateAsync());
		expect(told()).toEqual([{ title: 'Opgeslagen.' }, NOT_UPDATED]);
	});

	test('stays pending until every query has loaded again, also when one failed first', async () => {
		let answerCosts: (costs: string) => void = () => undefined;
		const costs = new Promise<string>((resolve) => {
			answerCosts = resolve;
		});
		const screen = await openScreen([
			{ queryKey: ['events', 1], answers: ['old', FAILS] },
			{ queryKey: ['events', 1, 'costs'], answers: ['old', costs] },
		], () => useSave({
			save,
			refresh: [['events']],
		}));
		let isSettled = false;
		let saving = Promise.resolve();

		await act(async () => {
			saving = screen.read().mutateAsync().finally(() => {
				isSettled = true;
			});
			await vi.waitFor(() => expect(screen.queryClient.getQueryState(['events', 1])?.status).toBe('error'));
		});
		expect(isSettled).toBe(false);

		await act(async () => {
			answerCosts('new');
			await saving;
		});
		expect(screen.queryClient.getQueryData(['events', 1, 'costs'])).toBe('new');
		expect(told()).toEqual([NOT_UPDATED]);
	});

	test('only marks the data no screen shows as old: it does not load it, and says nothing', async () => {
		const screen = await openScreen([{ queryKey: ['events', 1, 'costs'], answers: ['old', 'new'] }], () => useSave({
			save,
			success: 'Opgeslagen.',
			refresh: [['events']],
		}));
		const loadHidden = vi.fn().mockResolvedValueOnce('old').mockRejectedValue(FAILS);

		await screen.queryClient.prefetchQuery({ queryKey: ['events', 2], queryFn: loadHidden });
		await act(() => screen.read().mutateAsync());
		expect(told()).toEqual([{ title: 'Opgeslagen.' }]);
		expect(loadHidden).toHaveBeenCalledTimes(1);
		expect(screen.queryClient.getQueryState(['events', 2])?.isInvalidated).toBe(true);
	});

	test('says nothing when data no screen shows fails to load, before the save or while it loads again', async () => {
		let answerCosts: (costs: string) => void = () => undefined;
		const costs = new Promise<string>((resolve) => {
			answerCosts = resolve;
		});
		const screen = await openScreen([{ queryKey: ['events', 1, 'costs'], answers: ['old', costs] }], () => useSave({
			save,
			success: 'Opgeslagen.',
			refresh: [['events']],
		}));
		const loadHidden = vi.fn().mockRejectedValue(FAILS);

		await screen.queryClient.prefetchQuery({ queryKey: ['events', 2], queryFn: loadHidden });
		await act(async () => {
			const saving = screen.read().mutateAsync();

			await vi.waitFor(() => expect(screen.queryClient.getQueryState(['events', 1, 'costs'])?.fetchStatus).toBe('fetching'));
			await screen.queryClient.prefetchQuery({ queryKey: ['events', 2], queryFn: loadHidden });
			answerCosts('new');
			await saving;
		});
		expect(loadHidden).toHaveBeenCalledTimes(2);
		expect(told()).toEqual([{ title: 'Opgeslagen.' }]);
	});

	test('that failed shows only its failure, also when its data then does not load again', async () => {
		const screen = await openScreen([{ queryKey: ['events', 1, 'costs'], answers: ['old', FAILS] }], () => useSave({
			save: async () => {
				throw new Error('refused');
			},
			success: 'Opgeslagen.',
			failure: 'Opslaan lukte niet.',
			refresh: [['events']],
			refreshAfterFailure: true,
		}));

		await act(() => expect(screen.read().mutateAsync()).rejects.toThrow('refused'));
		expect(told()).toEqual([{ type: 'error', title: 'Opslaan lukte niet.' }]);
		expect(screen.queryClient.getQueryState(['events', 1, 'costs'])?.status).toBe('error');
	});
});

describe('a switch', () => {
	const queryKey = ['me', 'push-choices'];

	// The switch of a choice that is 'off': it shows 'on' at once, and 'off' again when saving failed.
	const useChoiceSwitch = (save: () => Promise<void>) => {
		const queryClient = useQueryClient();

		return useSaveSwitch({
			queryKey,
			mutationKey: [...queryKey, 'save'],
			save,
			show: (_change: void, isBack) => queryClient.setQueryData(queryKey, isBack ? 'off' : 'on'),
			failure: 'Je keuze is niet opgeslagen. Probeer het nog eens.',
			refresh: queryKey,
		});
	};

	test('whose data loads again shows no toast', async () => {
		const screen = await openScreen([{ queryKey, answers: ['off', 'on'] }], () => useChoiceSwitch(async () => undefined));

		await act(() => screen.read().mutateAsync());
		expect(told()).toEqual([]);
		expect(screen.queryClient.getQueryData(queryKey)).toBe('on');
	});

	test('whose data does not load again says so once, and keeps showing the choice', async () => {
		const screen = await openScreen([{ queryKey, answers: ['off', FAILS] }], () => useChoiceSwitch(async () => undefined));

		await act(() => screen.read().mutateAsync());
		expect(told()).toEqual([NOT_UPDATED]);
		expect(screen.queryClient.getQueryData(queryKey)).toBe('on');
	});

	test('that failed goes back with only its failure, also when its data then does not load again', async () => {
		const screen = await openScreen([{ queryKey, answers: ['off', FAILS] }], () => useChoiceSwitch(async () => {
			throw new Error('refused');
		}));

		await act(() => expect(screen.read().mutateAsync()).rejects.toThrow('refused'));
		expect(told()).toEqual([{ type: 'error', title: 'Je keuze is niet opgeslagen. Probeer het nog eens.' }]);
		expect(screen.queryClient.getQueryData(queryKey)).toBe('off');
	});
});
