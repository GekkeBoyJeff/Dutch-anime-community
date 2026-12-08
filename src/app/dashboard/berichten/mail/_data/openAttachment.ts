// What: opens a file that came with a mail in a new tab, through a link that works for a minute. A toast says when it
// could not be opened.
// Why: a file's name under an open mail on "Berichten › Mail" opens it. The bucket "mail" is private, so the file is
// only reachable through such a signed link.
// Use: onClick={() => openAttachment(attachment)}

import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';

import type { Attachment } from './loadMail';

export const openAttachment = async (attachment: Attachment): Promise<void> => {
	const { data, error } = await getSupabase().storage.from('mail').createSignedUrl(attachment.storage_path, 60);

	if (error) {
		notify({
			type: 'error',
			title: 'Het bestand is niet geopend. Probeer het opnieuw.',
		});
		return;
	}

	window.open(data.signedUrl, '_blank', 'noopener');
};
