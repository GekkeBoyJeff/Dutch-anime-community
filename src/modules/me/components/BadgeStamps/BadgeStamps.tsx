import { useQuery } from '@tanstack/react-query';

import { classNames } from '@/lib/classNames';
import { OWN_BADGES_URL } from '@/lib/urls/buildOwnUrls';
import Card from '@/materials/components/Card/Card';
import ListItem from '@/materials/components/ListItem/ListItem';
import Stamp from '@/materials/components/Stamp/Stamp';
import type { StampProps } from '@/materials/components/Stamp/Stamp';
import QueryContent from '@/materials/dashboard/QueryContent/QueryContent';
import type { OwnBadges } from '@/modules/me/data/ownBadges';
import { ownBadgesQuery } from '@/modules/me/data/ownBadges';

// How the badges show: 'stamps' large from the laptop width up and as the row of small stamps below it (Jij), 'row'
// the row of small stamps at every width (Start).
type BadgeStampsLayout = 'stamps' | 'row';

export type BadgeStampsProps = {
	// How the badges show (see BadgeStampsLayout). Defaults to 'stamps'.
	layout?: BadgeStampsLayout;
};

// The empty circles in the row of small stamps before the first badge.
const EMPTY_STAMPS: StampProps[] = [{}, {}, {}];

// The two lines beside the stamps: how many badges and the next chance ("3 badges", "Volgende kans: Dutch Comic Con,
// 21 nov"), or without one where to get the first.
const getBadgeLines = ({ items, next }: OwnBadges) => {
	if (items.length === 0) {
		return {
			title: 'Nog geen badges',
			sub: next ? `Je eerste haal je bij de DAC-stand, op ${next.firstDay}` : 'Je eerste haal je bij de DAC-stand.',
		};
	}

	return {
		title: items.length === 1 ? '1 badge' : `${items.length} badges`,
		sub: next ? `Volgende kans: ${next.conventionName}, ${next.firstDay}` : undefined,
	};
};

type BadgeStampsContentProps = {
	// The member's badges and the next con.
	badges: OwnBadges;
	// How the badges show.
	layout: BadgeStampsLayout;
};

// What the card holds once the badges have loaded.
const BadgeStampsContent = ({
	badges,
	layout,
}: BadgeStampsContentProps) => {
	const { items, next } = badges;
	const lines = getBadgeLines(badges);
	const smallStamps = items.map((badge) => ({
		value: badge.shortName,
		text: badge.shortYear,
		tone: badge.tone,
	}));

	return (
		<>
			{layout === 'stamps' && items.length > 0 && (
				<ul className="badge-stamps-stamps">
					{items.map((badge) => (
						<li
							key={badge.eventId}
							className="badge-stamps-stamp"
						>
							<Stamp
								value={badge.shortName}
								text={badge.edition}
								title={badge.name}
								sub={badge.scannedOn}
								tone={badge.tone}
								size="m"
							/>
						</li>
					))}
					{next && (
						<li className="badge-stamps-stamp">
							<Stamp
								label="Volgende"
								value={next.shortName}
								text={next.firstDay}
								title={next.name}
								sub={next.days}
								size="m"
								isUpcoming
							/>
						</li>
					)}
				</ul>
			)}
			{layout === 'stamps' && items.length === 0 && (
				<div className="badge-stamps-empty">
					{next && (
						<Stamp
							label="Volgende"
							value={next.shortName}
							text={next.firstDay}
							size="m"
							isUpcoming
						/>
					)}
					<div className="badge-stamps-lines">
						<p className="body badge-stamps-total">{lines.title}</p>
						<p className="body is-small badge-stamps-next">{lines.sub}</p>
					</div>
				</div>
			)}
			<div className="badge-stamps-row">
				<ul
					className="badge-stamps-small"
					// The stamps only repeat what the title says ("3 badges"), so a screen reader skips them.
					aria-hidden="true"
				>
					{(items.length > 0 ? smallStamps : EMPTY_STAMPS).map((stamp, index) => (
						<li
							// The stamps have no id of their own and keep their order.
							key={index}
							className="badge-stamps-small-stamp"
						>
							<Stamp
								{...stamp}
								size="s"
							/>
						</li>
					))}
				</ul>
				<ul className="badge-stamps-total-row">
					<ListItem
						title={lines.title}
						sub={lines.sub}
						trailingIcon="chevron-right"
						url={OWN_BADGES_URL}
					/>
				</ul>
			</div>
		</>
	);
};

/**
 * BadgeStamps is the card "Badges": a stamp for every con where your card was scanned at the DAC stand, with the next
 * con dashed and "Alles" to the page with all your badges, or a row of small stamps with how many and the next chance
 * that leads to that page. It loads the badges itself and shows nothing in the card while they load.
 */
const BadgeStamps = ({ layout = 'stamps' }: BadgeStampsProps) => {
	const badges = useQuery(ownBadgesQuery());
	const hasBadges = (badges.data?.items.length ?? 0) > 0;

	return (
		<Card
			variant="inset"
			title="Badges"
			link={layout === 'stamps' && hasBadges
				? {
					value: 'Alles',
					url: OWN_BADGES_URL,
				}
				: undefined}
			className={classNames('badge-stamps', `is-${layout}`)}
		>
			<QueryContent
				query={badges}
				failedText="Je badges zijn niet geladen."
			>
				{(loaded) => (
					<BadgeStampsContent
						badges={loaded}
						layout={layout}
					/>
				)}
			</QueryContent>
		</Card>
	);
};

export default BadgeStamps;
