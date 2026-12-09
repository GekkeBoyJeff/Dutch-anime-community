// What: puts a form or a mail conversation in the archive, takes it back to the inbox, or marks it unread again, and
// loads "Berichten" again. A toast says whether it worked.
// Why: the ⋯ menu of an open form on "Berichten › Formulieren" and of an open conversation on "Berichten › Mail":
// "Markeren als ongelezen", and "Archiveren" or "Terug naar de inbox".
// Use: const changeMessage = useChangeMessage(); changeMessage.mutate({ change: 'archive', target });

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';

import type { MessageTarget } from '../_parts/Conversation';

// What a menu item does.
export type MessageChange = 'archive' | 'unarchive' | 'unread';

// The change, and the form or conversation it is for.
type MessageChangeRequest = {
	change: MessageChange;
	target: MessageTarget;
};

// What the toast says once a change is saved.
const DONE_TEXTS: Record<MessageChange, string> = {
	archive: 'Gearchiveerd.',
	unarchive: 'Terug in de inbox.',
	unread: 'Staat weer als ongelezen.',
};

// A form keeps both on its own row. A conversation is in the archive on its own row, and unread while a mail that came
// in to it is.
const saveChange = ({ change, target }: MessageChangeRequest) => {
	const supabase = getSupabase();
	const archivedAt = change === 'archive' ? new Date().toISOString() : null;

	if (target.kind === 'form' && change === 'unread') {
		return supabase.from('form_messages').update({ read_at: null }).eq('id', target.id);
	}

	if (target.kind === 'form') {
		return supabase.from('form_messages').update({ archived_at: archivedAt }).eq('id', target.id);
	}

	if (change === 'unread') {
		return supabase.from('mail_messages').update({ read_at: null }).eq('conversation_id', target.id).eq('direction', 'in');
	}

	return supabase.from('mail_conversations').update({ archived_at: archivedAt }).eq('id', target.id);
};

const changeMessage = async (request: MessageChangeRequest): Promise<void> => {
	const { error } = await saveChange(request);

	if (error) {
		throw error;
	}
};

export const useChangeMessage = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: changeMessage,
		// The toast shows as soon as the change is saved; the save stays pending until "Berichten" has loaded again.
		onSuccess: (_data, { change }) => {
			notify({ title: DONE_TEXTS[change] });

			return queryClient.invalidateQueries({ queryKey: ['messages'] });
		},
		onError: () => notify({
			type: 'error',
			title: 'Dat lukte niet. Probeer het opnieuw.',
		}),
	});
};
