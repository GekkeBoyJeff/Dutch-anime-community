// What: the one way a dashboard save is written: it runs the save, says in a toast what happened or that it failed, and
// loads again the queries in `refresh`. The save stays pending until they have loaded, so a form shows the saved data
// without flashing back to the old values.
// Why: every module saves, tells and refreshes the same way, so a save is a few lines in its subject file instead of a
// file of its own.
// Use: export const useRemoveNote = () => useSave({ save: (noteId: number) => getSupabase().rpc(…).throwOnError(),
// success: 'Notitie verwijderd.', failure: 'Verwijderen lukte niet. Probeer het opnieuw.', refresh: [['members']] });

import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { QueryKey } from '@tanstack/react-query';

import { notify } from '@/materials/components/Notification/Notification';

type SaveOptions<TSaved, TResult> = {
	// A Supabase call ends in .throwOnError(), so a database error makes the save fail.
	save: (saved: TSaved) => PromiseLike<TResult>;
	// The toast when it worked: a text, or one made from what was saved and what the save returned (undefined for none).
	// Without it, no toast.
	success?: string | ((saved: TSaved, result: TResult) => string | undefined);
	// The toast when it failed: a text, or one made from the error and what was saved. Without it, no toast.
	failure?: string | ((error: Error, saved: TSaved) => string);
	refresh: QueryKey[];
};

export const useSave = <TSaved = void, TResult = unknown>({
	save,
	success,
	failure,
	refresh,
}: SaveOptions<TSaved, TResult>) => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: async (saved: TSaved) => save(saved),
		// The returned promise keeps the save pending until the queries have loaded again.
		onSuccess: (result, saved) => {
			const title = typeof success === 'function' ? success(saved, result) : success;

			if (title) {
				notify({ title });
			}

			return Promise.all(refresh.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
		},
		onError: (error, saved) => {
			if (!failure) {
				return;
			}

			notify({
				type: 'error',
				title: typeof failure === 'string' ? failure : failure(error, saved),
			});
		},
	});
};
