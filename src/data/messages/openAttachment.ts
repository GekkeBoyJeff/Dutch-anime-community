// What: opens a file of a conversation: a PDF, a picture or plain text in a new tab, anything else saved as a download.
// A file that came with a mail, or of an answer already in Sent, is fetched from the mailbox on the spot by the Edge
// Function mail-attachment; a file of an answer that is not sent yet comes from the Storage bucket mail-answer-files; a
// file chosen in the answer field is still on the device (openChosenFile). A toast says when it could not.
// useOpenAttachment also says which files are on their way, for the list that shows "Wordt opgehaald…" on them.
// Why: a file's name in a mail of an open conversation in "Berichten" (a form's or a mail's) opens it, and so does a
// file chosen for an answer. A file of a mail is kept nowhere else: it stays in the mailbox, and its row only says where.
// Use: const files = useOpenAttachment(); onOpen: () => files.open(attachment), isPending:
// files.fetchingIds.includes(attachment.id); or onOpen: () => openChosenFile(file)

import { FunctionsHttpError } from '@supabase/supabase-js';
import { useState } from 'react';

import { ANSWER_FILES_BUCKET } from '@/data/messages/messages';
import { getSupabase } from '@/data/supabase';
import { downloadFile } from '@/lib/downloadFile';
import { notify } from '@/lib/notify';
import type { ConversationAttachment } from '@/materials/dashboard/messages/MessageConversation/MessageConversation';

// The kinds of picture the dashboard shows from a blob: on the dashboard's own origin, where a picture can be opened in a
// tab of its own, so only kinds that never run script (no SVG). A file of a mail opens in a tab when it is one of them,
// and a picture inside a mail's text shows when it is one of them (mailPictures.ts).
export const PICTURE_TYPES = ['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/avif', 'image/bmp'];

// A blob opens on the dashboard's own origin, so only these types may show in a tab: none of them runs script. Anything
// else (HTML, SVG, XML …) could read the session there, and is only ever downloaded.
const TAB_TYPES = ['application/pdf', 'text/plain', ...PICTURE_TYPES];

// What the toast says when mail-attachment answers with one of these.
const FAILED_TEXTS: Record<string, string> = {
	paused: 'Inloggen bij deze mailbox lukt even niet. Probeer het later opnieuw.',
	gone: 'Dit bestand staat niet meer in de mailbox.',
};

const DEFAULT_FAILED_TEXT = 'Het bestand is niet geopend. Probeer het opnieuw.';

// The type a file's row or the device gave, without its parameters ("text/plain; charset=utf-8").
export const toBareType = (contentType: string): string => (contentType.split(';')[0] ?? '').trim().toLowerCase();

// The status mail-attachment answered with, such as 'paused', or 'error' when it gave none or the bucket refused.
const readFailedStatus = async (error: unknown): Promise<string> => {
	if (!(error instanceof FunctionsHttpError)) {
		return 'error';
	}

	const answer = await error.context.json().catch(() => ({}));

	return answer.status ?? 'error';
};

// Shows a file in the tab opened for it at the click, with the type its row gives, or saves it under its own name when
// a tab may not show that type: a Blob from mail-attachment has the type it came with, application/octet-stream, which a
// browser never shows.
const showFile = (data: Blob, fileName: string, type: string, tab: Window | null) => {
	if (!TAB_TYPES.includes(type)) {
		downloadFile(data, fileName);
		return;
	}

	tab?.location.replace(URL.createObjectURL(new Blob([data], { type })));
};

// The file itself: from the bucket while its answer is not in Sent yet, else from the mailbox through mail-attachment,
// which sends every file as plain bytes. A picture inside a mail's text comes the same way (mailPictures.ts).
export const fetchAttachment = async (attachment: ConversationAttachment): Promise<Blob | null> => {
	if (attachment.storage_path) {
		const { data } = await getSupabase().storage.from(ANSWER_FILES_BUCKET).throwOnError().download(attachment.storage_path);

		return data;
	}

	const { data, error } = await getSupabase().functions.invoke<Blob>('mail-attachment', {
		body: { attachment_id: attachment.id },
	});

	if (error) {
		throw error;
	}

	return data;
};

export const openAttachment = async (attachment: ConversationAttachment): Promise<void> => {
	const type = toBareType(attachment.content_type);
	// The tab opens at the click itself, while the file is still on its way: a browser lets only a click open a tab.
	const tab = TAB_TYPES.includes(type) ? window.open('', '_blank') : null;

	try {
		const data = await fetchAttachment(attachment);

		if (!data) {
			throw new Error('No file came back.');
		}

		showFile(data, attachment.file_name, type, tab);
	} catch (error) {
		tab?.close();
		const status = await readFailedStatus(error);

		notify({
			type: 'error',
			title: FAILED_TEXTS[status] ?? DEFAULT_FAILED_TEXT,
		});
	}
};

// Opens a file of a conversation as openAttachment does, and holds the ids of the files on their way until each is shown
// or failed. The fetch starts in the click itself, so the tab openAttachment opens for it is still allowed.
export const useOpenAttachment = () => {
	const [fetchingIds, setFetchingIds] = useState<number[]>([]);

	const open = async (attachment: ConversationAttachment) => {
		setFetchingIds((ids) => [...ids, attachment.id]);
		await openAttachment(attachment);
		setFetchingIds((ids) => ids.filter((id) => id !== attachment.id));
	};

	return {
		open,
		fetchingIds,
	};
};

// Opens a file chosen in the answer field, before it is sent: it is still on the device.
export const openChosenFile = (file: File) => {
	const type = toBareType(file.type);
	const tab = TAB_TYPES.includes(type) ? window.open('', '_blank') : null;

	showFile(file, file.name, type, tab);
};
