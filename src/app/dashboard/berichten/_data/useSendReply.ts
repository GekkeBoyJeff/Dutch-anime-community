// What: stores an answer to a form or a mail through reply_to_message(), and loads "Berichten" again, so the answer
// shows as a bubble that says "Wordt verstuurd". A toast says when it failed.
// Why: the answer field at the bottom of every open conversation in "Berichten › Formulieren" and "Berichten › Mail".
// The database puts the answer in its conversation, from the conversation's mailbox (a form's from contact@), and marks
// what it answers read; the Edge Function mail-sync then sends it over SMTP within a minute.
// Use: const sendReply = useSendReply(); sendReply.mutate({ target, body }, { onSuccess: () => … });

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';

import type { MessageTarget } from '../_parts/Conversation';

// An answer as the field sends it.
type NewReply = {
	target: MessageTarget;
	body: string;
};

const sendReply = async ({ target, body }: NewReply): Promise<void> => {
	const { error } = await getSupabase().rpc('reply_to_message', target.kind === 'form'
		? {
			form_message_id: target.id,
			body,
		}
		: {
			conversation_id: target.id,
			body,
		});

	if (error) {
		throw error;
	}
};

// An answer shows in its conversation and marks what it answers read, so everything under 'messages' loads again.
export const useSendReply = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: sendReply,
		// The send stays pending until the messages have loaded again, so the bubble shows when the field empties.
		onSuccess: () => queryClient.invalidateQueries({ queryKey: ['messages'] }),
		onError: () => notify({
			type: 'error',
			title: 'Niet verstuurd. Probeer het opnieuw.',
		}),
	});
};
