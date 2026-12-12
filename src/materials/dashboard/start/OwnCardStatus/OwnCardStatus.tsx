// OwnCardStatus is "Je kaart" and "Je status" on "Start": the member's card, which tilts, turns and opens on the full
// screen as under "Jij", and where they stand with the house rules. It loads the card itself, from the query "Jij" shows
// it from, and shows nothing while it loads. Its root lays out nothing (display: contents), so the two cards stand in
// the column of whoever places it, and on a page they enter one after the other like the cards around them.

import { useQuery } from '@tanstack/react-query';

import { ownCardQuery } from '@/data/me/ownCard';
import type { OwnCard } from '@/data/me/ownCard';
import { useDashboard } from '@/hooks/useDashboard';
import { formatDate } from '@/lib/formatDates';
import { OWN_CARD_URL } from '@/lib/me/buildOwnUrls';
import { getStandingTag } from '@/lib/members/getStanding';
import Tag from '@/materials/basics/Tag/Tag';
import Card from '@/materials/components/Card/Card';
import CardPanel from '@/materials/components/CardPanel/CardPanel';
import QueryContent from '@/materials/dashboard/QueryContent/QueryContent';

// The line under the status pill: no warns, until when the last warn counts, or since when the member is banned.
const formatStatusLine = (own: OwnCard): string => {
	if (own.ban) {
		return `Gebannen sinds ${formatDate(own.ban.since, 'dayWithYear')}.`;
	}

	if (own.countingWarns.length === 0) {
		return 'Geen warns.';
	}

	let lastEnd = own.countingWarns[0]?.countsUntil ?? '';

	for (const warn of own.countingWarns) {
		if (warn.countsUntil > lastEnd) {
			lastEnd = warn.countsUntil;
		}
	}

	return `Telt tot ${formatDate(lastEnd, 'dayWithYear')}.`;
};

const OwnCardStatus = () => {
	const { own } = useDashboard();
	const ownCard = useQuery(ownCardQuery(own));

	return (
		<QueryContent
			query={ownCard}
			failedText="Je kaart is niet geladen."
		>
			{(card) => (
				<div className="own-card-status">
					<Card
						title="Je kaart"
						link={{
							value: 'Naar je kaart',
							url: OWN_CARD_URL,
						}}
					>
						<CardPanel card={card.card} />
					</Card>
					<Card
						title="Je status"
						link={{
							value: 'Huisregels',
							url: '/regels/',
						}}
					>
						<div className="own-card-status-standing">
							<Tag
								value={getStandingTag(card.standing, 'Alles in orde').value}
								tone={getStandingTag(card.standing, 'Alles in orde').tone}
								isPill
							/>
							<p className="body">{formatStatusLine(card)}</p>
						</div>
					</Card>
				</div>
			)}
		</QueryContent>
	);
};

export default OwnCardStatus;
