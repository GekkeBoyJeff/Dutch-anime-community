// SupporterTier is the card "Supporter" on "Jij": your supporter tier and since when you give, over the three tiers as a
// path that is gold up to yours, or "Steun DAC" and the total the first tier starts at when you have none. The whole
// card leads to "Jij › Supporter".

import type { OwnSupport } from '@/data/me/ownCard';
import { classNames } from '@/lib/classNames';
import { formatDate } from '@/lib/formatDates';
import { formatEuros } from '@/lib/formatEuros';
import { OWN_SUPPORT_URL } from '@/lib/me/buildOwnUrls';
import { SUPPORTER_TIERS } from '@/lib/money/supporterTiers';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Card from '@/materials/components/Card/Card';

export type SupporterTierProps = {
	// What the member gave on Ko-fi: their tier and the day of their first donation.
	support: OwnSupport;
};

// The two lines of the card: "Kaikei-supporter" and "Sinds maart 2025", or without a tier "Steun DAC" and
// "Vanaf € 5,00".
const getSupporterLines = (tierName: string | undefined, since: string | undefined) => {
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

const SupporterTier = ({ support }: SupporterTierProps) => {
	const ownTier = SUPPORTER_TIERS.find((tier) => tier.id === support.tier);
	const lines = getSupporterLines(ownTier?.name, support.since);

	return (
		<Card
			title="Supporter"
			className="supporter-tier"
		>
			<div className="supporter-tier-row">
				<div className="supporter-tier-text">
					<p className="title is-h4 supporter-tier-title">
						<Interactive
							url={OWN_SUPPORT_URL}
							value={lines.title}
						/>
					</p>
					<p className="body is-small supporter-tier-sub">{lines.sub}</p>
				</div>
				<Icon name="chevron-right" />
			</div>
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
						)}
						aria-current={tier.id === support.tier ? 'step' : undefined}
					>
						<span className="body is-small supporter-tier-name">{tier.name}</span>
						<span className="body is-small supporter-tier-amount">{formatEuros(tier.fromCents)}</span>
					</li>
				))}
			</ol>
		</Card>
	);
};

export default SupporterTier;
