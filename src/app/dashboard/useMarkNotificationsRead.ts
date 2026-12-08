// What: marks the signed-in member's notifications as read, one when it is opened or all of them ("Alles gelezen"),
// then loads the notifications again, so the bell's panel and the "Meldingen" page both show them read; when it fails
// it says so in a toast.
// Why: the panel and the page both mark notifications read, so they do it the same way. Without a filter on the
// member: RLS lets a member change only their own notifications, and the column grant only read_at.
// Use: const markRead = useMarkNotificationsRead(); markRead.mutate(id); (or markRead.mutate(undefined) for all)

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';

import { notificationsQuery } from './loadNotifications';

// What the toast says when marking them read failed.
const ALL_STILL_UNREAD = 'Je meldingen staan nog op ongelezen. Probeer het opnieuw.';
const ONE_STILL_UNREAD = 'Deze melding staat nog op ongelezen.';

const markRead = async (id?: number) => {
	let unread = getSupabase()
		.from('notifications')
		.update({ read_at: new Date().toISOString() })
		.is('read_at', null);

	if (id !== undefined) {
		unread = unread.eq('id', id);
	}

	const { error } = await unread;

	if (error) {
		throw error;
	}
};

export const useMarkNotificationsRead = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: markRead,
		onSuccess: () => queryClient.invalidateQueries({ queryKey: notificationsQuery().queryKey }),
		onError: (_error, id) => notify({
			type: 'error',
			title: id === undefined ? ALL_STILL_UNREAD : ONE_STILL_UNREAD,
		}),
	});
};
