// What: loads the file of a mail's attachment from the private bucket mail, as a file the cost panel can upload as the
// invoice.
// Why: "Als kosten toevoegen" in "Berichten › Mail" opens "Geld › Kosten" with ?bijlage=<attachment id>, and the
// panel opens with that invoice in it. Only the Oyabun can read that bucket.
// Use: const file = await loadMailAttachment(attachmentId);

import { getSupabase } from '@/lib/supabase';

export const loadMailAttachment = async (attachmentId: number): Promise<File> => {
	const supabase = getSupabase();
	const { data: attachment, error } = await supabase
		.from('mail_attachments')
		.select('file_name, content_type, storage_path')
		.eq('id', attachmentId)
		.single();

	if (error) {
		throw error;
	}

	const { data: blob, error: downloadError } = await supabase.storage.from('mail').download(attachment.storage_path);

	if (downloadError) {
		throw downloadError;
	}

	return new File([blob], attachment.file_name, { type: attachment.content_type });
};
