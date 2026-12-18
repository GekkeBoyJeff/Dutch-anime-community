// The front: the member's photo in its ring, name, handle and favourite anime, and at the foot the visits (or the group
// of the team) and the supporter tier.

import { AMELIA_PHOTO } from '@/materials/basics/Avatar/Avatar';
import Icon from '@/materials/basics/Icon/Icon';
import Media from '@/materials/basics/Media/Media';

import { PHOTO_SIZES } from './MemberCard';
import type { MemberCardSize } from './MemberCard';

type MemberCardFrontProps = {
	// The member's name as it shows on the card.
	name: string;
	// The Discord handle, with the @.
	handle: string;
	// The favourite anime. Empty: no line for it.
	favoriteAnime: string;
	// The photo the member picked. Without it the card shows Amelia.
	photoUrl?: string;
	// The empty card of the login page: no photo.
	isEmpty: boolean;
	// The group of the team, shown at the foot in place of the visits. Defaults to none.
	teamGroup?: string;
	// How many times the card was scanned at the DAC stand.
	visits: number;
	// The supporter tier's name, written at the foot: 'Kaikei'. Defaults to none.
	tierLabel?: string;
	// The card's size, which decides how wide the photo is drawn.
	size: MemberCardSize;
};

const MemberCardFront = ({
	name,
	handle,
	favoriteAnime,
	photoUrl,
	isEmpty,
	teamGroup,
	visits,
	tierLabel,
	size,
}: MemberCardFrontProps) => (
	<>
		<div className="member-card-photo">
			<span className="member-card-ring" />
			{isEmpty ? (
				<span className="member-card-photo-empty">
					<Icon name="user" />
				</span>
			) : (
				<Media
					src={photoUrl || AMELIA_PHOTO}
					alt=""
					size={PHOTO_SIZES[size]}
					ratio="1by1"
				/>
			)}
		</div>

		<p className="member-card-name">{name}</p>
		<p className="member-card-handle">{handle}</p>

		{favoriteAnime && (
			<div className="member-card-favorite">
				<p className="member-card-label">Favoriete anime</p>
				<p className="member-card-favorite-title">{favoriteAnime}</p>
			</div>
		)}

		<div className="member-card-foot">
			{teamGroup ? (
				<div className="member-card-team">
					<p className="member-card-label">In het team</p>
					<p className="member-card-team-title">{teamGroup}</p>
				</div>
			) : (
				<p className="member-card-visits">
					<span className="member-card-count">{visits}</span>
					<span className="member-card-visits-text">
						keer bij de
						<br />
						DAC-stand
					</span>
				</p>
			)}
			{tierLabel && (
				<p className="member-card-supporter">
					<span className="member-card-tier">{tierLabel}</span>
					supporter
				</p>
			)}
		</div>
	</>
);

export default MemberCardFront;
