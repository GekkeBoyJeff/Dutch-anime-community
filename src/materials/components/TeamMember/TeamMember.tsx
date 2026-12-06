// TeamMember is one person of the DAC team as a card: a band with the lines of the member card (or their own banner)
// and their role, their face in the ring of their rank, their name with their Discord username and group, what they
// do, and "Bekijk ledenkaart", which opens their member card large. Its colours come from the section it stands on, so
// the same card works on every colorset.

import { classNames } from '@/lib/classNames';
import { AMELIA_PHOTO } from '@/materials/basics/Avatar/Avatar';
import Button from '@/materials/basics/Button/Button';
import Media from '@/materials/basics/Media/Media';
import type { MediaProps, MediaSize } from '@/materials/basics/Media/Media';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import type { CardViewerItem } from '@/materials/components/CardViewer/CardViewer';
import { hasOwnName } from '@/materials/components/MemberCard/MemberCard';

// The person as the team shows them (see CardViewerItem, the same item opens large in CardViewer): their member card
// gives the face, the name, the username and the colour of the ring; the role is a tag on the band, the group follows
// the username.
export type TeamMemberProps = CardViewerItem & {
	// Their own banner in the band at the top, in place of the gold lines and the logo. Defaults to none.
	media?: MediaProps;
	// Called by "Bekijk ledenkaart", or a click anywhere on the card: the team opens this person's member card large.
	onOpen: () => void;
};

// The width of the photo file inside the ring, which is as wide as the photo on a member card of size M.
const PHOTO_SIZE = 72;

// The widest the banner is drawn, measured on the site: the whole band of a card in one column (phone) or two (tablet).
// On a desktop the band is narrower than 3 by 1, so the banner that covers its height is wider than the band.
const BANNER_SIZE: MediaSize = {
	default: 688,
	tablet: 560,
	desktop: 312,
};

const TeamMember = ({
	card,
	role,
	groupTitle,
	responsibilities = [],
	media,
	onOpen,
}: TeamMemberProps) => {
	const firstName = card.name.split(' ')[0];
	const isHandleShown = hasOwnName(card);

	return (
		<article className={classNames('team-member', `is-${card.rank}`)}>
			<div className="team-member-band">
				{media && (
					<Media
						{...media}
						variant="plain"
						size={BANNER_SIZE}
						ratio="3by1"
					/>
				)}
				{role && (
					<Tag value={role} />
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
				/>
			</span>
			<div className="team-member-names">
				<Title
					text={card.name}
					size={3}
					element="p"
				/>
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
			<Button
				value="Bekijk ledenkaart"
				variant="secondary"
				size="small"
				icon="arrow-right"
				isWide
				ariaLabel={`Bekijk ledenkaart van ${card.name}`}
				onClick={onOpen}
			/>
		</article>
	);
};

export default TeamMember;
