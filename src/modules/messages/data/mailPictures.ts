// The pictures inside a mail that came in, as its card in "Berichten" shows them (MailHtml): a picture that is a part
// of the mail (cid:) comes from the mailbox through the Edge Function mail-attachment, as a file of the mail does; a
// picture on the web comes through mail-image, which fetches it on DAC's server, so its sender never sees the member's
// address or browser. Whoever may read the mail sees its pictures: both functions look the mail up as the signed-in
// member, so RLS decides.

import { queryOptions } from '@tanstack/react-query';

import { getSupabase } from '@/data/supabase';
import { MILLISECONDS_PER_MINUTE } from '@/lib/durations';
import type { ConversationAttachment } from '@/modules/messages/components/MessageConversation/MessageConversation';
import { fetchAttachment, PICTURE_TYPES, toBareType } from '@/modules/messages/data/attachments';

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
// shows it, and hands over only a picture of the kinds it allows, as plain bytes.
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
