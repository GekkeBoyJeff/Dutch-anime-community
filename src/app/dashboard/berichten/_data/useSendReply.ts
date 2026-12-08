// What: sends an answer from contact@ to a form or a mail through reply_to_message(), and loads "Berichten" again. A
// toast says whether it worked.
// Why: "Versturen" under an open form on "Berichten › Formulieren" and under an open mail on "Berichten › Mail"; the
// page sends it and closes the box. The database stores the answer and marks an answered form handled; the Edge
// Function mail-sync then sends it over SMTP within a minute.
// Use: const sendReply = useSendReply(); sendReply.mutate({ target, body }, { onSuccess: () => … });

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';

// What an answer goes to: a form, with the name of who sent it for the toast, or a mail.
export type ReplyTarget =
	| {
		kind: 'form';
		id: number;
		name: string;
	}
	| {
		kind: 'mail';
		id: number;
	};

// An answer as the box sends it.
type NewReply = {
	target: ReplyTarget;
	body: string;
};

const sendReply = async ({ target, body }: NewReply): Promise<void> => {
	const { error } = await getSupabase().rpc('reply_to_message', target.kind === 'form'
		? {
			form_message_id: target.id,
			body,
		}
		: {
			mail_id: target.id,
			body,
		});

	if (error) {
		throw error;
	}
};

// An answer shows under its form or mail, and makes a form handled, so everything under 'messages' loads again.
export const useSendReply = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: sendReply,
		// The toast shows as soon as the answer is stored; the send stays pending until the messages have loaded again.
		onSuccess: (_data, { target }) => {
			notify({ title: target.kind === 'form' ? `Verstuurd vanaf contact@. ${target.name} staat als afgehandeld.` : 'Verstuurd vanaf contact@.' });

			return queryClient.invalidateQueries({ queryKey: ['messages'] });
		},
		onError: () => notify({
			type: 'error',
			title: 'Niet verstuurd. Probeer het opnieuw.',
		}),
	});
};
