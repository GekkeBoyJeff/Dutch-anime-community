import { useQuery } from '@tanstack/react-query';

import { useDashboard } from '@/hooks/useDashboard';
import { formatDate } from '@/lib/formatDates';
import { OWN_CARD_URL } from '@/lib/urls/buildOwnUrls';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Card from '@/materials/components/Card/Card';
import ListItem from '@/materials/components/ListItem/ListItem';
import QueryContent from '@/materials/dashboard/QueryContent/QueryContent';
import type { OwnCard } from '@/modules/me/data/ownCard';
import { ownCardQuery } from '@/modules/me/data/ownCard';
import { getStandingTag } from '@/modules/members/lib/getStanding';

// The line under the status: no warns, until when the last warn counts, or since when the member is banned.
const formatStatusLine = (own: OwnCard): string => {
	if (own.ban) {
		return `Gebannen sinds ${formatDate(own.ban.since, 'dayWithYear')}`;
	}

	if (own.countingWarns.length === 0) {
		return 'Geen warns';
	}

	let lastEnd = own.countingWarns[0]?.countsUntil ?? '';

	for (const warn of own.countingWarns) {
		if (warn.countsUntil > lastEnd) {
			lastEnd = warn.countsUntil;
		}
	}

	return `Telt tot ${formatDate(lastEnd, 'dayWithYear')}`;
};

/**
 * OwnStatus is the card "Je status" on "Start" and "Jij": where the signed-in member stands with the house rules, as
 * one row that leads to the house rules, or with a warn or a ban to "Jij", where "Waarom" says why. It loads the card
 * itself, from the query "Jij" shows it from, and shows nothing while it loads.
 */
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
				let icon: IconName = 'warning';

				if (isFine) {
					icon = 'shield';
				} else if (card.ban) {
					icon = 'ban';
				}

				return (
					<Card
						variant="inset"
						title="Je status"
					>
						<ul>
							<ListItem
								mark={{
									icon,
									tone: isFine ? 'green' : 'default',
								}}
								title={status.value}
								sub={`${formatStatusLine(card)} · ${isFine ? 'Huisregels' : 'Waarom'}`}
								trailingIcon="chevron-right"
								url={isFine ? '/regels/' : OWN_CARD_URL}
							/>
						</ul>
					</Card>
				);
			}}
		</QueryContent>
	);
};

export default OwnStatus;
