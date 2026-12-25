// What: the one way a dashboard save is written. useSave runs the save, says in a toast what happened (with "Ongedaan
// maken" when it can be undone) or that it failed, and loads again the queries in `refresh`; the save stays pending
// until they have loaded, so a form shows the saved data without flashing back to the old values. When one of them
// does not load, a toast says that what is on screen is not up to date. useSaveSwitch (below) saves a switch or tick
// at once, without "Opslaan".
// Why: every module saves, tells and refreshes the same way, so a save is a few lines in its subject file instead of a
// file of its own.
// Use: export const useRemoveNote = () => useSave({ save: (noteId: number) => getSupabase().rpc(…).throwOnError(),
// success: 'Notitie verwijderd.', failure: 'Verwijderen lukte niet. Probeer het opnieuw.', refresh: [['members']] });

import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { QueryClient, QueryKey } from '@tanstack/react-query';

import { notify } from '@/lib/notify';

// A toast: a short line at the bottom of the screen that confirms what happened or says that something went wrong,
// with "Ongedaan maken" when it can be undone. notify() (notify.js) shows it; the success of a save may give one.
export type NotificationItem = {
	// The short sentence that confirms what happened ("Gepubliceerd. Het staat op de site en in de agenda.").
	title: string;
	// 'done' for something that worked (a tick), 'error' for something that went wrong (a warning sign).
	// Defaults to 'done'.
	type?: 'done' | 'error';
	// Shows "Ongedaan maken" in the toast, and is called when it is pressed.
	onUndo?: () => void;
};

// The failure toast of a save that has no better words for what went wrong.
export const SAVE_FAILURE = 'Opslaan lukte niet. Probeer het opnieuw.';

// The toast after a save that worked, when a part on screen did not load again and still shows what it had before.
const NOT_UPDATED: NotificationItem = {
	type: 'error',
	title: 'Gelukt, maar wat je ziet is niet bijgewerkt. Open de pagina opnieuw.',
};

// Loads the queries under these keys again, and resolves once each has loaded or failed: true when none failed. Only
// those on screen ('active') load and are watched; the others are marked as old and load when they are shown.
// invalidateQueries resolves either way, and with throwOnError it rejects at the first failure, before the other
// queries of its key have loaded, so the failures are counted on the queries themselves.
const loadAgain = async (queryClient: QueryClient, keys: QueryKey[]) => {
	const queries = keys.flatMap((queryKey) => queryClient.getQueryCache().findAll({ queryKey, type: 'active' }));
	const failuresBefore = queries.map((query) => query.state.errorUpdateCount);

	await Promise.all(keys.map((queryKey) => queryClient.invalidateQueries({ queryKey })));

	return queries.every((query, index) => query.state.errorUpdateCount === failuresBefore[index]);
};

type SaveOptions<TSaved, TResult> = {
	// A Supabase call ends in .throwOnError(), so a database error makes the save fail.
	save: (saved: TSaved) => PromiseLike<TResult>;
	// The toast when it worked: a text, or one made from what was saved and what the save returned: a text, a whole toast
	// such as one with "Ongedaan maken" ({ title, onUndo }), or undefined for none. Without it, no toast.
	success?: string | ((saved: TSaved, result: TResult) => string | NotificationItem | undefined);
	// The toast when it failed: a text, or one made from the error and what was saved. Without it, no toast.
	failure?: string | ((error: Error, saved: TSaved) => string);
	refresh: QueryKey[];
	// Loads the queries in refresh again after a failure too: for a save of several steps, some of which may have saved
	// (copying a question, uploading photos one by one), or one the database may refuse because the data changed under
	// it (a block that filled up). Defaults to false.
	refreshAfterFailure?: boolean;
};

export const useSave = <TSaved = void, TResult = unknown>({
	save,
	success,
	failure,
	refresh,
	refreshAfterFailure = false,
}: SaveOptions<TSaved, TResult>) => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: async (saved: TSaved) => save(saved),
		// The returned promise keeps the save pending until the queries have loaded again.
		onSuccess: async (result, saved) => {
			const toast = typeof success === 'function' ? success(saved, result) : success;

			if (toast) {
				notify(typeof toast === 'string' ? { title: toast } : toast);
			}

			const hasLoaded = await loadAgain(queryClient, refresh);

			if (!hasLoaded) {
				notify(NOT_UPDATED);
			}
		},
		// With refreshAfterFailure, the returned promise keeps a failed save pending until the queries have loaded again.
		onError: (error, saved) => {
			if (failure) {
				notify({
					type: 'error',
					title: typeof failure === 'string' ? failure : failure(error, saved),
				});
			}

			return refreshAfterFailure ? loadAgain(queryClient, refresh) : undefined;
		},
	});
};

type SwitchOptions<TSwitch> = {
	// The query that shows the switch: a load of it still on its way is stopped first, so it cannot put the old value
	// back.
	queryKey: QueryKey;
	// The key the switches of one list share, so the hook can tell whether another one is still on its way.
	mutationKey: QueryKey;
	// A Supabase call ends in .throwOnError(), so a database error makes the switch go back.
	save: (change: TSwitch) => PromiseLike<unknown>;
	// Puts the switch in the loaded data, over what is there now, so two switches flipped quickly do not undo each
	// other; with isBack, puts the old value back after a failure.
	show: (change: TSwitch, isBack: boolean) => void;
	// The toast when saving failed.
	failure: string;
	// What loads again once the last of several quick switches is saved, so one answer cannot undo another.
	refresh: QueryKey;
};

// A switch or tick that saves by itself (the push choices, the packing list, "Mee naar huis" on Start): it moves at once,
// goes back with a toast when saving fails, and its data loads again after the last of several quick switches, with a
// toast when it does not load.
export const useSaveSwitch = <TSwitch,>({
	queryKey,
	mutationKey,
	save,
	show,
	failure,
	refresh,
}: SwitchOptions<TSwitch>) => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationKey,
		mutationFn: async (change: TSwitch) => save(change),
		onMutate: async (change) => {
			await queryClient.cancelQueries({ queryKey });
			show(change, false);
		},
		onError: (_error, change) => {
			show(change, true);
			notify({
				type: 'error',
				title: failure,
			});
		},
		onSettled: async (_result, error) => {
			if (queryClient.isMutating({ mutationKey }) === 1) {
				const hasLoaded = await loadAgain(queryClient, [refresh]);

				// A switch that went back has said so in its own toast.
				if (!hasLoaded && !error) {
					notify(NOT_UPDATED);
				}
			}
		},
	});
};

