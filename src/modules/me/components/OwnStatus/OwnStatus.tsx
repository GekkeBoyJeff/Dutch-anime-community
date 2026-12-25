import { formatDate } from '@/lib/formatDates';
import { OWN_CARD_URL } from '@/lib/urls/buildOwnUrls';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Card from '@/materials/components/Card/Card';
import ListItem from '@/materials/components/ListItem/ListItem';
import type { OwnCard } from '@/modules/me/data/ownCard';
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

type OwnStatusProps = {
	// The member's card, with where they stand, their ban and the warns that count now.
	ownCard: OwnCard;
};

/**
 * OwnStatus is the card "Je status" on "Start" and "Jij": where the signed-in member stands with the house rules, as
 * one row that leads to the house rules, or with a warn or a ban to "Jij", where "Waarom" says why.
 */
const OwnStatus = ({ ownCard }: OwnStatusProps) => {
	const status = getStandingTag(ownCard.standing, 'Alles in orde');
	const isFine = status.tone === 'good';
	let icon: IconName = 'warning';

	if (isFine) {
		icon = 'shield';
	} else if (ownCard.ban) {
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
					sub={`${formatStatusLine(ownCard)} · ${isFine ? 'Huisregels' : 'Waarom'}`}
					trailingIcon="chevron-right"
					url={isFine ? '/regels/' : OWN_CARD_URL}
				/>
			</ul>
		</Card>
	);
};

export default OwnStatus;
