import { classNames } from '@/lib/classNames';
import Progress from '@/materials/basics/Progress/Progress';
import Title from '@/materials/basics/Title/Title';
import { formatRoundTime } from '@/modules/pictionary/lib/savedRound';
import type { RoundClockTime } from '@/modules/pictionary/lib/savedRound';

export type RoundClockProps = {
	// The clock at this moment, as getRoundClock gives it: the seconds it shows, how much of the time is left, and
	// whether the time is ending.
	clock: RoundClockTime;
};

/**
 * RoundClock is the time a round of Anime Pictionary has left, large, over a bar that empties with it, red in its last
 * seconds; a round without a limit shows the time drawn so far, without a bar.
 */
const RoundClock = ({ clock }: RoundClockProps) => (
	<div className={classNames('round-clock', clock.isEnding && 'is-ending')}>
		<Title
			text={formatRoundTime(clock.seconds)}
			size="jumbo"
			element="p"
		/>
		{clock.left !== undefined && (
			<Progress
				value={clock.left}
				max={1}
				ariaLabel="Tijd over"
			/>
		)}
	</div>
);

export default RoundClock;
