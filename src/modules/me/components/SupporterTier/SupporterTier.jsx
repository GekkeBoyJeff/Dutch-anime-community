import { classNames } from '@/lib/classNames';
import { formatDate } from '@/lib/formatDates';
import { formatEuros } from '@/lib/formatEuros';
import { OWN_SUPPORT_URL } from '@/lib/urls/buildOwnUrls';
import Card from '@/materials/components/Card/Card';
import ListItem from '@/materials/components/ListItem/ListItem';
import { SUPPORTER_TIERS } from '@/modules/money/lib/supporterTiers';

// The two lines of the row: "Kaikei-supporter" and "Sinds maart 2025", or without a tier "Steun DAC" and
// "Vanaf € 5,00".
const getSupporterLines = (tierName, since) => {
	if (!tierName || !since) {
		return {
			title: 'Steun DAC',
			sub: `Vanaf ${formatEuros(SUPPORTER_TIERS[0].fromCents)}`,
		};
	}

	return {
		title: `${tierName}-supporter`,
		sub: `Sinds ${formatDate(since, 'monthWithYear')}`,
	};
};

/**
 * SupporterTier is the card "Supporter" on "Jij" and "Start": your supporter tier and since when you give, or "Steun
 * DAC" and the total the first tier starts at when you have none, as a row that leads to "Jij › Supporter", on "Jij"
 * with the three tiers under it as a path of dots that is gold up to yours.
 */
const SupporterTier = ({
	// What the member gave on Ko-fi: their tier and the day of their first donation.
	support,
	// How the card shows: 'path' the row with the three tiers under it as a path (Jij), 'row' only the row (Start).
	// Defaults to 'path'.
	layout = 'path',
}) => {
	const ownTier = SUPPORTER_TIERS.find((tier) => tier.id === support.tier);
	const lines = getSupporterLines(ownTier?.name, support.since);

	return (
		<Card
			variant="inset"
			title="Supporter"
			className={classNames('supporter-tier', `is-${layout}`)}
		>
			<ul>
				<ListItem
					mark={{
						icon: 'heart',
						tone: ownTier ? 'dark' : 'yellow',
					}}
					title={lines.title}
					sub={lines.sub}
					trailingIcon="chevron-right"
					url={OWN_SUPPORT_URL}
				/>
			</ul>
			{layout === 'path' && (
				<ol
					className="supporter-tier-path"
					aria-label="Niveaus"
				>
					{SUPPORTER_TIERS.map((tier) => (
						<li
							key={tier.id}
							className={classNames(
								'supporter-tier-step',
								ownTier && tier.fromCents <= ownTier.fromCents && 'is-reached',
								tier.id === support.tier && 'is-own',
							)}
							aria-current={tier.id === support.tier ? 'step' : undefined}
						>
							<span
								className="supporter-tier-dot"
								aria-hidden="true"
							/>
							<span className="body is-small supporter-tier-name">{tier.name}</span>
							<span className="supporter-tier-amount">{formatEuros(tier.fromCents)}</span>
						</li>
					))}
				</ol>
			)}
		</Card>
	);
};

export default SupporterTier;
