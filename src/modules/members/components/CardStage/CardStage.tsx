// CardStage is a member card at its own size on a surface in the colour of the card's rank, with a soft light and the
// moving gold lines behind it, or something else on that same surface while the card waits, such as examples of
// notifications. A card is never shown scaled down in a white panel: wherever someone makes or gets their card (the
// login page, "Kaart afmaken") it stands on a CardStage.
// A consumer can tilt the card with --card-stage-tilt (an angle, such as -4deg; not set, it stands straight) and draw it
// smaller where a screen is low with --card-stage-zoom (0.8; not set, its own size). One whose own surface already has the
// colour of the rank sets --card-stage-surface to none and --card-stage-light to transparent.

import type { ReactNode } from 'react';

import GoldLines from '@/materials/basics/GoldLines/GoldLines';
import MemberCard from '@/modules/members/components/MemberCard/MemberCard';
import type { MemberCardProps, MemberCardRank } from '@/modules/members/components/MemberCard/MemberCard';

export type CardStageProps = {
	// The member card to show. Its rank also decides the colour of the surface around it.
	card: MemberCardProps;
	// A short line under the card ("Je kaart verandert mee"). Defaults to none.
	caption?: string;
	// What stands on the surface in place of the card. Defaults to the card.
	children?: ReactNode;
};

// The colorset of the surface for each rank, which sets the colour of any text on it (theme.scss). CardViewer uses it
// for the surface a card stands on in the full screen view.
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
	caption,
	children,
}: CardStageProps) => {
	return (
		<div
			className={`card-stage is-${card.rank}`}
			data-colorset={STAGE_COLORSETS[card.rank]}
		>
			{children ?? (
				<>
					<GoldLines variant="stage" />
					<MemberCard {...card} />
					{caption && <p className="body is-small card-stage-caption">{caption}</p>}
				</>
			)}
		</div>
	);
};

export default CardStage;
