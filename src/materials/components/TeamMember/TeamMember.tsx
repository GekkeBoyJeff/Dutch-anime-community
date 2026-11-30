// TeamMember is one person of the DAC team as a card: a band with the lines of the member card and their role, their
// face in the ring of their rank, their name with their Discord username and group, what they do, and "Bekijk
// ledenkaart", which opens their member card large. Its colours come from the section it stands on, so the same card
// works on every colorset.

import { classNames } from '@/lib/classNames';
import { AMELIA_PHOTO } from '@/materials/basics/Avatar/Avatar';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';
import Tag from '@/materials/basics/Tag/Tag';
import type { MemberCardProps } from '@/materials/components/MemberCard/MemberCard';

// One person of the team as the site shows them: on their card here, and large in TeamMemberViewer.
export type TeamMemberPerson = {
	// The person's member card. The face, the name and the username come from it, and its rank decides the colour of
	// the ring around the face.
	card: MemberCardProps;
	// What the person does in the team, as a tag on the card: 'Oyabun', 'Redacteur'. It can differ from the rank on the
	// card: a redacteur's card can be a stand-staff card. Without it there is no tag.
	role?: string;
	// The group the person stands in, after their username: 'De leiding'. Without it only the username shows.
	groupTitle?: string;
	// What the person is responsible for: three short points under "Wat Yuki doet". Defaults to none, which leaves out
	// the list.
	responsibilities?: string[];
};

export type TeamMemberProps = TeamMemberPerson & {
	// Called by "Bekijk ledenkaart", or a click anywhere on the card: the team opens this person's member card large.
	onOpen: () => void;
};

// The width of the photo file inside the ring, which is as wide as the photo on a member card of size M.
const PHOTO_SIZE = 72;

// Whether the person gave a name of their own. Without one the name is their Discord username, so the username under
// it would only repeat it. TeamMemberViewer asks the same.
export const hasOwnName = (card: MemberCardProps): boolean => {
	const username = card.handle.replace(/^@/, '');

	return card.name.toLocaleLowerCase() !== username.toLocaleLowerCase();
};

const TeamMember = ({
	card,
	role,
	groupTitle,
	responsibilities = [],
	onOpen,
}: TeamMemberProps) => {
	const firstName = card.name.split(' ')[0];
	const isHandleShown = hasOwnName(card);

	return (
		<article className={classNames('team-member', `is-${card.rank}`)}>
			<div className="team-member-band">
				{role && (
					<Tag
						value={role}
						className="team-member-role"
					/>
				)}
			</div>
			<span className="team-member-face">
				<span className="team-member-ring" />
				<Media
					variant="plain"
					src={card.photoUrl || AMELIA_PHOTO}
					alt=""
					size={PHOTO_SIZE}
					ratio="1by1"
					className="team-member-photo"
				/>
			</span>
			<div className="team-member-names">
				<p className="title is-h3 team-member-name">{card.name}</p>
				{(isHandleShown || groupTitle) && (
					<p className="body is-small team-member-handle">
						{isHandleShown && card.handle}
						{isHandleShown && groupTitle && (
							<span
								className="team-member-dot"
								aria-hidden="true"
							>
								·
							</span>
						)}
						{groupTitle}
					</p>
				)}
			</div>
			{responsibilities.length > 0 && (
				<div className="team-member-duties">
					<p className="body is-caption team-member-label">Wat {firstName} doet</p>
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
			{/* The link covers the whole card (its ::after), so a click anywhere opens the member card; the name in the
			    label tells a screen reader whose card it opens. */}
			<Interactive
				ariaLabel={`Bekijk ledenkaart van ${card.name}`}
				onClick={onOpen}
				className="team-member-open"
			>
				<span>Bekijk ledenkaart</span>
				<Icon name="arrow-right" />
			</Interactive>
		</article>
	);
};

export default TeamMember;
