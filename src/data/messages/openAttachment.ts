// What: opens a file that came with a mail: a PDF, a picture or plain text in a new tab, anything else saved as a
// download. The Edge Function mail-attachment fetches it from the mailbox on the spot; a toast says when it could not.
// Why: a file's name in a mail of an open conversation in "Berichten" (a form's or a mail's) opens it. The file is kept
// nowhere else: it stays in the mailbox, and its row only says where.
// Use: onClick={() => openAttachment(attachment)}

import { FunctionsHttpError } from '@supabase/supabase-js';

import { getSupabase } from '@/data/supabase';
import { downloadFile } from '@/lib/downloadFile';
import { notify } from '@/lib/notify';
import type { ConversationAttachment } from '@/materials/dashboard/messages/MessageConversation/MessageConversation';

// A blob opens on the dashboard's own origin, so only these types may show in a tab: none of them runs script. Anything
// else (HTML, SVG, XML …) could read the session there, and is only ever downloaded.
const TAB_TYPES = ['application/pdf', 'image/png', 'image/jpeg', 'image/gif', 'image/webp', 'text/plain'];

// What the toast says when mail-attachment answers with one of these.
const FAILED_TEXTS: Record<string, string> = {
	paused: 'Inloggen bij deze mailbox lukt even niet. Probeer het later opnieuw.',
	gone: 'Dit bestand staat niet meer in de mailbox.',
};

const DEFAULT_FAILED_TEXT = 'Het bestand is niet geopend. Probeer het opnieuw.';

// The status mail-attachment answered with, such as 'paused', or 'error' when it gave none.
const readFailedStatus = async (error: unknown): Promise<string> => {
	if (!(error instanceof FunctionsHttpError)) {
		return 'error';
	}

	const answer = await error.context.json().catch(() => ({}));

	return answer.status ?? 'error';
};

export const openAttachment = async (attachment: ConversationAttachment): Promise<void> => {
	// The type the mail gave, without its parameters ("text/plain; charset=utf-8").
	const type = (attachment.content_type.split(';')[0] ?? '').trim().toLowerCase();
	const isShownInTab = TAB_TYPES.includes(type);
	// The tab opens at the click itself, while the file is still on its way: a browser lets only a click open a tab.
	const tab = isShownInTab ? window.open('', '_blank') : null;
	const { data, error } = await getSupabase().functions.invoke<Blob>('mail-attachment', {
		body: { attachment_id: attachment.id },
	});

	if (error || !data) {
		tab?.close();
		const status = await readFailedStatus(error);

		notify({
			type: 'error',
			title: FAILED_TEXTS[status] ?? DEFAULT_FAILED_TEXT,
		});
		return;
	}

	// Saved under its own name: the Blob keeps the type it came with, application/octet-stream, which a browser never
	// shows.
	if (!isShownInTab) {
		downloadFile(data, attachment.file_name);
		return;
	}

	// The function sends every file as plain bytes; the row says what kind it is, so the tab can show it.
	tab?.location.replace(URL.createObjectURL(new Blob([data], { type })));
};
