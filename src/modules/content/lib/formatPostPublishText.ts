// What: what the publish dialog of a post says: where the post appears, and for a paid partnership until when and where
// the money is.
// Why: the editor shows it before a post goes on the site, so nobody is surprised by where it stands.
// Use: <PublishPostDialog text={formatPostPublishText(post, partnership)} … />

import { formatDate } from '@/lib/formatDates';
import { formatEuros } from '@/lib/formatEuros';
import type { PartnershipDraft } from '@/modules/content/components/PostSettings/PostSettings';
import type { Tables } from '@/types/database.types';

export const formatPostPublishText = (post: Tables<'posts'>, partnership: PartnershipDraft | null): string => {
	if (partnership === null) {
		return `Komt op Nieuws en in het blok Nieuws op Home. Boven de tekst komt “Geplaatst op” met de datum van vandaag.`;
	}

	const lastDay = partnership.liveUntil ? formatDate(partnership.liveUntil, 'weekdayShortDay') : '…';

	return `Komt op Nieuws en in het blok Nieuws op Home, met “In samenwerking met ${post.partner_name ?? ''}”, tot en met ${lastDay}. Boven de tekst komt “Geplaatst op” met de datum van vandaag. De ${formatEuros(partnership.amountCents)} staat bij Geld › Inkomsten.`;
};
