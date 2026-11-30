// TeamMember is one person of the DAC team: their own member card on a CardStage in the colour of their rank, and under
// it what they are responsible for. "Het team" shows people large, per group; "Over DAC" shows them small, three to a
// row.

import { classNames } from '@/lib/classNames';
import CardStage from '@/materials/components/CardStage/CardStage';
import type { MemberCardProps, ResponsiveMemberCardSize } from '@/materials/components/MemberCard/MemberCard';

// How a person shows (see TeamMemberProps).
export type TeamMemberSize = 'large' | 'small';

export type TeamMemberProps = {
	// The person's member card. Its size comes from `size`, so a size on the card itself is ignored.
	card: MemberCardProps;
	// What the person does in the team, in capitals under a large card: 'Oyabun', 'Redacteur'. It can differ from
	// the rank on the card: a redacteur's card can be a stand-staff card. Without it there is no line.
	role?: string;
	// What this person is responsible for: three short points. A trial yakuza gets the same three points as a
	// yakuza, because a trial yakuza is a yakuza with another title. Defaults to none, which shows no points.
	responsibilities?: string[];
	// How the person shows. large: the card at L from the desktop up and M below it, with the role and the points
	// as a plain list under it ("Het team"). small: the card at M, with "Is verantwoordelijk voor" and the points on
	// hairlines ("Over DAC"). Defaults to 'large'.
	size?: TeamMemberSize;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

// The card's size for each way of showing. A card is never scaled: each size has its own type, so a large person
// changes from an M to an L card where the layout gives it room.
const CARD_SIZES: Record<TeamMemberSize, ResponsiveMemberCardSize> = {
	large: {
		default: 'm',
		desktop: 'l',
	},
	small: 'm',
};

const TeamMember = ({
	card,
	role,
	responsibilities = [],
	size = 'large',
	className,
}: TeamMemberProps) => {
	const isLarge = size === 'large';
	const hasResponsibilities = responsibilities.length > 0;

	return (
		<article className={classNames('team-member', `is-${size}`, className)}>
			<CardStage
				card={{
					...card,
					size: CARD_SIZES[size],
				}}
			/>
			{isLarge && role && (
				<p className="body is-caption team-member-role">{role}</p>
			)}
			{!isLarge && hasResponsibilities && (
				<p className="body is-caption team-member-label">Is verantwoordelijk voor</p>
			)}
			{hasResponsibilities && (
				<ul className="team-member-list">
					{responsibilities.map((responsibility) => (
						<li
							key={responsibility}
							className="body team-member-item"
						>
							{responsibility}
						</li>
					))}
				</ul>
			)}
		</article>
	);
};

export default TeamMember;
