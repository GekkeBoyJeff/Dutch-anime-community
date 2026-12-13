// OwnStatus is the card "Je status" on "Start" and "Jij": where the signed-in member stands with the house rules, as a
// pill with one line under it, and a link to the house rules, or with a warn or a ban to "Jij", where "Waarom" says
// why. It loads the card itself, from the query "Jij" shows it from, and shows nothing while it loads.

import { useQuery } from '@tanstack/react-query';

import { ownCardQuery } from '@/data/me/ownCard';
import type { OwnCard } from '@/data/me/ownCard';
import { useDashboard } from '@/hooks/useDashboard';
import { formatDate } from '@/lib/formatDates';
import { OWN_CARD_URL } from '@/lib/me/buildOwnUrls';
import { getStandingTag } from '@/lib/members/getStanding';
import Tag from '@/materials/basics/Tag/Tag';
import Card from '@/materials/components/Card/Card';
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

const OwnStatus = () => {
	const { own } = useDashboard();
	const ownCard = useQuery(ownCardQuery(own));

	return (
		<QueryContent
			query={ownCard}
			failedText="Je status is niet geladen."
		>
			{(card) => {
				const status = getStandingTag(card.standing, 'Alles in orde');
				const isFine = status.tone === 'good';

				return (
					<Card
						title="Je status"
						link={isFine
							? {
								value: 'Huisregels',
								url: '/regels/',
							}
							: {
								value: 'Waarom',
								url: OWN_CARD_URL,
							}}
						className="own-status"
					>
						<div className="own-status-standing">
							<Tag
								value={status.value}
								tone={status.tone}
								isPill
							/>
							<p className="body">{formatStatusLine(card)}</p>
						</div>
					</Card>
				);
			}}
		</QueryContent>
	);
};

export default OwnStatus;
