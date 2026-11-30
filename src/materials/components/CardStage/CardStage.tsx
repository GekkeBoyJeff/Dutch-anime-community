// CardStage is a member card at its own size on a surface in the colour of the card's rank, with a soft light behind
// the card and a fine dot pattern around it. A card is never shown scaled down in a white panel: wherever a card is
// shown ("Jij", "Start", the team on "Over DAC") it stands on a CardStage.

import { classNames } from '@/lib/classNames';
import MemberCard from '@/materials/components/MemberCard/MemberCard';
import type { MemberCardProps, MemberCardRank } from '@/materials/components/MemberCard/MemberCard';

export type CardStageProps = {
	// The member card to show. Its rank also decides the colour of the surface around it.
	card: MemberCardProps;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

// The colorset of the surface for each rank, which sets the colour of the dots around the card and of any text on the
// surface (theme.scss). TeamMemberViewer uses it for the surface a person of the team stands on.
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
	className,
}: CardStageProps) => {
	return (
		<div
			className={classNames('card-stage', `is-${card.rank}`, className)}
			data-colorset={STAGE_COLORSETS[card.rank]}
		>
			<MemberCard {...card} />
		</div>
	);
};

export default CardStage;
