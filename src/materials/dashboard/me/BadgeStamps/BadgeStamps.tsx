// BadgeStamps is the card "Badges": a stamp for every con where your card was scanned at the DAC stand, with the next
// con dashed, or, below the laptop width, a row of small stamps with how many and the next chance, and "Alles" to the
// page with all your badges. It loads the badges itself and shows nothing in the card while they load.

import { useQuery } from '@tanstack/react-query';

import { ownBadgesQuery } from '@/data/me/ownBadges';
import type { OwnBadges } from '@/data/me/ownBadges';
import { OWN_BADGES_URL } from '@/lib/me/buildOwnUrls';
import Card from '@/materials/components/Card/Card';
import Stamp from '@/materials/components/Stamp/Stamp';
import QueryContent from '@/materials/dashboard/QueryContent/QueryContent';

type BadgeStampsContentProps = {
	// The member's badges and the next con.
	badges: OwnBadges;
};

// What the card holds once the badges have loaded.
const BadgeStampsContent = ({ badges }: BadgeStampsContentProps) => {
	const { items, next } = badges;

	if (items.length === 0) {
		const firstBadgeLine = next ? `Je eerste haal je bij de DAC-stand, op ${next.firstDay}` : 'Je eerste haal je bij de DAC-stand.';

		return (
			<div className="badge-stamps-empty">
				{next && (
					<Stamp
						label="Volgende"
						value={next.shortName}
						text={next.firstDay}
						isUpcoming
					/>
				)}
				<div className="badge-stamps-lines">
					<p className="body badge-stamps-total">Nog geen badges</p>
					<p className="body is-small badge-stamps-next">{firstBadgeLine}</p>
				</div>
			</div>
		);
	}

	return (
		<>
			<ul className="badge-stamps-stamps">
				{items.map((badge) => (
					<li key={badge.eventId}>
						<Stamp
							value={badge.shortName}
							text={badge.edition}
							title={badge.name}
							sub={badge.scannedOn}
						/>
					</li>
				))}
				{next && (
					<li>
						<Stamp
							label="Volgende"
							value={next.shortName}
							text={next.firstDay}
							title={next.name}
							sub={next.days}
							isUpcoming
						/>
					</li>
				)}
			</ul>
			<div className="badge-stamps-summary">
				<ul className="badge-stamps-row">
					{items.map((badge) => (
						<li key={badge.eventId}>
							<Stamp
								value={badge.shortNameWithYear}
								size="s"
							/>
						</li>
					))}
				</ul>
				<div className="badge-stamps-lines">
					<p className="body badge-stamps-total">{items.length === 1 ? '1 badge' : `${items.length} badges`}</p>
					{next && <p className="body is-small badge-stamps-next">{`Volgende kans: ${next.conventionName}, ${next.firstDay}`}</p>}
				</div>
			</div>
		</>
	);
};

const BadgeStamps = () => {
	const badges = useQuery(ownBadgesQuery());

	return (
		<Card
			title="Badges"
			link={{
				value: 'Alles',
				url: OWN_BADGES_URL,
			}}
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
