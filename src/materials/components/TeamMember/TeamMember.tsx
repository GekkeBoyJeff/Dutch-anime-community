// TeamMember is one person of the DAC team: their face in the ring of their rank, their name and their role. Point at it,
// or give it focus (a tap does that on a phone), and the face turns into their own member card with what they are
// responsible for beside it. So a whole team fits on one screen, and every card still shows everything on it.

import { classNames } from '@/lib/classNames';
import { buildResponsiveClasses } from '@/lib/responsive';
import type { Responsive } from '@/lib/responsive';
import { AMELIA_PHOTO } from '@/materials/basics/Avatar/Avatar';
import Media from '@/materials/basics/Media/Media';
import Tag from '@/materials/basics/Tag/Tag';
import MemberCard from '@/materials/components/MemberCard/MemberCard';
import type { MemberCardProps } from '@/materials/components/MemberCard/MemberCard';

// Which way the card and the list grow when the face turns. 'end': the card over the face and the list after it, for
// a face with room on its right. 'start': the list before the card, for a face near the right edge. On a phone the
// list always stands under the card; there 'end' lines the card up with the face's left edge and 'start' with its
// right edge.
export type TeamMemberSide = 'end' | 'start';

export type TeamMemberProps = {
	// The person's member card, shown at size M when the face turns. The face is the photo on it.
	card: MemberCardProps;
	// What the person does in the team, as a tag under the name and as the heading beside the card: 'Oyabun',
	// 'Redacteur'. It can differ from the rank on the card: a redacteur's card can be a stand-staff card. Without it
	// there is no tag.
	role?: string;
	// What this person is responsible for: three short points beside the card. Defaults to none, which leaves out the
	// list.
	responsibilities?: string[];
	// Which way the card and the list grow (see TeamMemberSide), one value or one per screen. The block that places
	// the faces knows which face stands near an edge. Defaults to 'end'.
	opensTo?: Responsive<TeamMemberSide>;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

// The width of the photo file inside the ring: the ring is 96 pixels wide on a phone and 120 from a tablet up.
const PHOTO_SIZES = {
	default: 80,
	tablet: 104,
};

const TeamMember = ({
	card,
	role,
	responsibilities = [],
	opensTo = 'end',
	className,
}: TeamMemberProps) => {
	const firstName = card.name.split(' ')[0];

	return (
		// tabIndex lets a keyboard reach the face, and lets a tap on a phone give it focus: the card shows while the face
		// has focus. The card and the list stay in the page for screen readers, so they hear everything without turning.
		<article
			className={classNames('team-member', `is-${card.rank}`, buildResponsiveClasses('is-opens', opensTo), className)}
			tabIndex={0}
		>
			<span className="team-member-face">
				<span className="team-member-ring" />
				<Media
					variant="plain"
					src={card.photoUrl || AMELIA_PHOTO}
					alt=""
					size={PHOTO_SIZES}
					ratio="1by1"
					className="team-member-photo"
				/>
			</span>
			<p className="title is-h4 team-member-name">{card.name}</p>
			{role && (
				<Tag
					value={role}
					className="team-member-role"
				/>
			)}
			<div className="team-member-turn">
				<div className="team-member-flip">
					<MemberCard
						{...card}
						size="m"
						className="team-member-card"
					/>
				</div>
				{responsibilities.length > 0 && (
					<div className="team-member-duties">
						<p className="body is-caption team-member-label">Wat {firstName} doet</p>
						{role && (
							<p className="title is-h4 team-member-duties-role">{role}</p>
						)}
						<ul className="team-member-list">
							{responsibilities.map((responsibility) => (
								<li
									key={responsibility}
									className="body is-small team-member-item"
								>
									{responsibility}
								</li>
							))}
						</ul>
					</div>
				)}
			</div>
		</article>
	);
};

export default TeamMember;
