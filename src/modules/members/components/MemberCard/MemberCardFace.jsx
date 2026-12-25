import { classNames } from '@/lib/classNames';

// The colours and lines of each rank come from a colorset, so the text on a dark card is light and on a light card
// dark. The colorsets are the ones in theme.scss.
const RANK_COLORSETS = {
	member: 'secondary',
	'stand-staff': 'primary',
	'event-manager': 'primary',
	'trial-yakuza': 'light',
	yakuza: 'dark',
	'head-yakuza': 'dark',
	oyabun: 'dark',
};

// What both faces of the card share: the pattern and the mark of the rank, the frame, the supporter rim, the shine and
// the light, and the head with the DAC logo and the rank.
const MemberCardFaceDecoration = ({
	// The rank: the oyabun's card has a second, inner frame.
	// A MemberCardRank of team.ts.
	rank,
	// The rank as it is written in the corner, e.g. "Lid".
	rankLabel,
	// The supporter tier whose rim shows now.
	tier,
	// The rim the card had before a change of tier, which stays under the new rim (or fades out) until its animation
	// ends.
	previousTier,
	// How many new tiers the card has shown; each one remounts the new rim, so its animation plays again.
	tierReveals,
	// Called when a rim's reveal or fade ends, so the old rim can go.
	onRimAnimationEnd,
}) => {
	return (
		<>
			<span className="member-card-pattern" />
			<span className="member-card-mark" />
			<span className="member-card-frame" />
			{rank === 'oyabun' && (
				<span className="member-card-frame is-inner" />
			)}
			{previousTier && (
				<span
					className={classNames('member-card-rim', `is-${previousTier}`, !tier && 'is-leaving')}
					onAnimationEnd={onRimAnimationEnd}
				/>
			)}
			{tier && (
				<span
					key={tierReveals}
					className={classNames('member-card-rim', `is-${tier}`, tierReveals > 0 && 'is-revealing')}
					onAnimationEnd={onRimAnimationEnd}
				/>
			)}
			<span className="member-card-shine" />
			<span className="member-card-light" />

			<div className="member-card-head">
				<span className="member-card-brand">
					<span className="member-card-logo" />
					<span className="member-card-brand-text">Dutch Anime Community</span>
				</span>
				<span className="member-card-role">
					<span className="member-card-role-dot" />
					{rankLabel}
				</span>
			</div>
		</>
	);
};

/**
 * One side of the card: the colours of the rank, what both sides share, and what is on this side.
 */
const MemberCardFace = ({
	// Which side this is, a MemberCardSide of team.ts.
	side,
	// Whether this side faces the viewer now; the other side is hidden from screen readers and the keyboard.
	isVisible,
	// What is on this side.
	children,
	...decoration
}) => (
	<div
		className={classNames('member-card-face', `is-${side}`)}
		data-colorset={RANK_COLORSETS[decoration.rank]}
		aria-hidden={!isVisible}
		inert={!isVisible}
	>
		<MemberCardFaceDecoration {...decoration} />
		{children}
	</div>
);

export default MemberCardFace;
