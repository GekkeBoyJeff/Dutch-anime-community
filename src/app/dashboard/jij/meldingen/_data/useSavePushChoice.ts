// What: saves one of the signed-in member's push choices. The switch moves at once; when saving fails it goes back and
// a toast says so.
// Why: every switch on "Jij › Meldingen" saves by itself, without an "Opslaan", so it shows the new choice before the
// database has answered.
// Use: const savePushChoice = useSavePushChoice(); savePushChoice.mutate({ kind: 'events', push: false });

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';

import { pushChoicesQuery } from './loadPushChoices';
import type { NotificationKind } from './loadPushChoices';

// One choice: whether a kind of notification comes as a push.
type PushChoice = {
	kind: NotificationKind;
	push: boolean;
};

// The saves of all switches share this key, so the hook can tell whether another one is still on its way.
const SAVE_KEY = ['me', 'push-choices', 'save'];

// Stores one choice. There is no upsert: a member may only update the `push` column, and an upsert would also write
// `kind`. So the row is updated, and added when it was not there yet.
const savePushChoice = async ({ kind, push }: PushChoice) => {
	const supabase = getSupabase();
	const { data, error } = await supabase
		.from('notification_preferences')
		.update({ push })
		.eq('kind', kind)
		.select('kind');

	if (error) {
		throw error;
	}

	if (data.length > 0) {
		return;
	}

	const { error: insertError } = await supabase
		.from('notification_preferences')
		.insert({
			kind,
			push,
		});

	if (insertError) {
		throw insertError;
	}
};

export const useSavePushChoice = () => {
	const queryClient = useQueryClient();
	const { queryKey } = pushChoicesQuery();

	// Puts one choice in the loaded choices, over the ones there now, so two switches flipped quickly do not undo each
	// other.
	const showPush = (kind: NotificationKind, push: boolean) => queryClient.setQueryData(queryKey, (choices) => choices && {
		...choices,
		[kind]: push,
	});

	return useMutation({
		mutationKey: SAVE_KEY,
		mutationFn: savePushChoice,
		// A load still on its way is stopped first, so it cannot put the old choice back.
		onMutate: async ({ kind, push }) => {
			await queryClient.cancelQueries({ queryKey });
			showPush(kind, push);
		},
		onError: (_error, { kind, push }) => {
			showPush(kind, !push);
			notify({
				type: 'error',
				title: 'Je keuze is niet opgeslagen. Probeer het nog eens.',
			});
		},
		// The choices load again once the last of several quick switches is saved, so one answer cannot undo another.
		onSettled: async () => {
			if (queryClient.isMutating({ mutationKey: SAVE_KEY }) === 1) {
				await queryClient.invalidateQueries({ queryKey });
			}
		},
	});
};
