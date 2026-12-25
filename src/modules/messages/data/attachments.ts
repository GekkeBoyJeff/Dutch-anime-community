// The files of a conversation in "Berichten", a form's or a mail's: opening one that came with a mail or went with an
// answer, one chosen for an answer that is still on the device, and the pictures inside a mail that came in, as its
// card shows them (MailHtml). A file of a mail is kept nowhere else: it stays in the mailbox, and the Edge Function
// mail-attachment fetches it on the spot with the member's own session, so RLS decides who finds it. A file of an
// answer that is not sent yet waits in the Storage bucket mail-answer-files.

import { FunctionsHttpError } from '@supabase/supabase-js';
import { queryOptions } from '@tanstack/react-query';
import { useState } from 'react';

import { getSupabase } from '@/data/supabase';
import { downloadFile } from '@/lib/downloadFile';
import { MILLISECONDS_PER_MINUTE } from '@/lib/durations';
import { notify } from '@/lib/notify';
import { ANSWER_FILES_BUCKET } from '@/modules/messages/data/messages';
import type { ConversationAttachment } from '@/modules/messages/data/messages';

// The kinds of picture the dashboard shows from a blob: on the dashboard's own origin, where a picture can be opened in a
// tab of its own, so only kinds that never run script (no SVG). A file of a mail opens in a tab when it is one of them,
// and a picture inside a mail's text shows when it is one of them (loadMailPart).
const PICTURE_TYPES = ['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/avif', 'image/bmp'];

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
const toBareType = (contentType: string): string => (contentType.split(';')[0] ?? '').trim().toLowerCase();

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
// which sends every file as plain bytes. A picture inside a mail's text comes the same way (loadMailPart).
const fetchAttachment = async (attachment: ConversationAttachment): Promise<Blob | null> => {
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

// Opens a file of a conversation: a PDF, a picture or plain text in a new tab, anything else saved as a download. A
// toast says when it could not.
const openAttachment = async (attachment: ConversationAttachment): Promise<void> => {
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

const PART_PREFIX = /^cid:/i;

// A part of the mail its HTML shows by Content-ID, from the mailbox, as a Blob of its own kind. Null when the mail has
// no such part, or when its kind is not a picture the dashboard shows.
const loadMailPart = async (source: string, pictures: ConversationAttachment[]): Promise<Blob | null> => {
	const contentId = source.replace(PART_PREFIX, '');
	const picture = pictures.find((item) => item.content_id === contentId);
	const type = toBareType(picture?.content_type ?? '');

	if (!picture || !PICTURE_TYPES.includes(type)) {
		return null;
	}

	const data = await fetchAttachment(picture);

	return data ? new Blob([data], { type }) : null;
};

// A picture on the web, through mail-image, which first checks that the member may read the mail and that the mail
// shows it, and hands over only a picture of the kinds it allows, as plain bytes. It fetches the picture on DAC's
// server, so its sender never sees the member's address or browser.
const loadWebPicture = async (mailId: number, source: string): Promise<Blob | null> => {
	const { data, error } = await getSupabase().functions.invoke<Blob>('mail-image', {
		body: {
			mail_id: mailId,
			url: source,
		},
	});

	if (error) {
		throw error;
	}

	return data;
};

// One picture of the mail `mailId`, for its card: `source` is its address in the mail's HTML (cid: or https:), and
// `pictures` the parts of the mail its HTML shows. Returns the picture, or null for one the card does not show; a
// picture that could not be fetched fails, and its place stays empty.
// eslint-disable-next-line @tanstack/query/exhaustive-deps -- the parts of a mail never change, and the key names the mail
export const mailPictureQuery = (mailId: number, source: string, pictures: ConversationAttachment[]) => queryOptions({
	queryKey: ['messages', 'mail-picture', mailId, source],
	queryFn: () => (PART_PREFIX.test(source) ? loadMailPart(source, pictures) : loadWebPicture(mailId, source)),
	// A picture of a mail never changes: 'static' keeps a save in "Berichten", which loads ['messages'] again, from
	// fetching every picture again, and keeps the pictures out of the copy of the cache on the device.
	staleTime: 'static',
	// A picture can be 5 MB: once its mail is closed it leaves memory after ten minutes, not after the dashboard's day.
	gcTime: 10 * MILLISECONDS_PER_MINUTE,
});
