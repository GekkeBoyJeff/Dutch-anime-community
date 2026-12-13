// BadgeStamps is the card "Badges": a stamp for every con where your card was scanned at the DAC stand, with the next
// con dashed and "Alles" to the page with all your badges, or, below the laptop width, a row of small stamps with how
// many and the next chance that leads to that page. It loads the badges itself and shows nothing in the card while
// they load.

import { useQuery } from '@tanstack/react-query';

import { ownBadgesQuery } from '@/data/me/ownBadges';
import type { OwnBadges } from '@/data/me/ownBadges';
import { OWN_BADGES_URL } from '@/lib/me/buildOwnUrls';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Card from '@/materials/components/Card/Card';
import Stamp from '@/materials/components/Stamp/Stamp';
import QueryContent from '@/materials/dashboard/QueryContent/QueryContent';

// The empty circles in the row of small stamps before the first badge.
const EMPTY_PLACES = [1, 2, 3];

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
};

// What the card holds once the badges have loaded.
const BadgeStampsContent = ({ badges }: BadgeStampsContentProps) => {
	const { items, next } = badges;
	const lines = getBadgeLines(badges);

	return (
		<>
			{items.length > 0 ? (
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
			) : (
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
			<div className="badge-stamps-summary">
				<ul
					className="badge-stamps-row"
					aria-hidden="true"
				>
					{items.length > 0
						? items.map((badge) => (
							<li
								key={badge.eventId}
								className="badge-stamps-place"
							>
								<Stamp
									value={badge.shortName}
									text={badge.shortYear}
									tone={badge.tone}
									size="s"
								/>
							</li>
						))
						: EMPTY_PLACES.map((place) => (
							<li
								key={place}
								className="badge-stamps-place"
							>
								<Stamp size="s" />
							</li>
						))}
				</ul>
				<div className="badge-stamps-lines">
					<p className="body badge-stamps-total">
						<Interactive
							url={OWN_BADGES_URL}
							value={lines.title}
						/>
					</p>
					{lines.sub && <p className="body is-small badge-stamps-next">{lines.sub}</p>}
				</div>
				<Icon name="chevron-right" />
			</div>
		</>
	);
};

const BadgeStamps = () => {
	const badges = useQuery(ownBadgesQuery());
	const hasBadges = (badges.data?.items.length ?? 0) > 0;

	return (
		<Card
			variant="inset"
			title="Badges"
			link={hasBadges
				? {
					value: 'Alles',
					url: OWN_BADGES_URL,
				}
				: undefined}
			className="badge-stamps"
		>
			<QueryContent
				query={badges}
				failedText="Je badges zijn niet geladen."
			>
				{(loaded) => <BadgeStampsContent badges={loaded} />}
			</QueryContent>
		</Card>
	);
};

export default BadgeStamps;
