// CardStage is a member card at its own size on a surface in the colour of the card's rank, with a soft light behind
// the card and a fine dot pattern around it. A card is never shown scaled down in a white panel: wherever a card is
// shown ("Jij", "Start", the login page) it stands on a CardStage.
// A consumer can tilt the card with --card-stage-tilt (an angle, such as -4deg); not set, it stands straight.

import MemberCard from '@/modules/members/components/MemberCard/MemberCard';
import type { MemberCardProps, MemberCardRank } from '@/modules/members/components/MemberCard/MemberCard';

export type CardStageProps = {
	// The member card to show. Its rank also decides the colour of the surface around it.
	card: MemberCardProps;
};

// The colorset of the surface for each rank, which sets the colour of the dots around the card and of any text on the
// surface (theme.scss). CardViewer uses it for the surface a card stands on in the full screen view.
export const STAGE_COLORSETS: Record<MemberCardRank, string> = {
	member: 'light',
	'stand-staff': 'primary',
	'event-manager': 'primary',
	'trial-yakuza': 'light',
	yakuza: 'dark',
	'head-yakuza': 'dark',
	oyabun: 'dark',
};

const CardStage = ({
	card,
}: CardStageProps) => {
	return (
		<div
			className={`card-stage is-${card.rank}`}
			data-colorset={STAGE_COLORSETS[card.rank]}
		>
			<MemberCard {...card} />
		</div>
	);
};

export default CardStage;
