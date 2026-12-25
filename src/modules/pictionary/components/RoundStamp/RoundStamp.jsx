import { classNames } from '@/lib/classNames';
import Media from '@/materials/basics/Media/Media';

// The stamp's size: 's' on a chip in the corner of the drawing, on the last screen of the game and on the
// "Publieksscherm"; 'l' under the answer of a round drawn on paper on the "Publieksscherm".
type RoundStampSize = 's' | 'l';

export type RoundStampProps = {
	// The event, or null for none: the stamp then shows only DAC and the day.
	eventName: string | null;
	// The day, as the stamp shows it: "Zaterdag 21 november 2026".
	day: string;
	// How large the stamp is: 's' or 'l'.
	size: RoundStampSize;
};

// The width of DAC's logo in each size; an SVG.
const LOGO_SIZES: Record<RoundStampSize, number> = {
	s: 32,
	l: 80,
};

// The type step of the event and the day in each size.
const TEXT_SIZES: Record<RoundStampSize, string> = {
	s: 'is-small',
	l: 'is-large',
};

/**
 * RoundStamp is DAC's stamp on the answer of a round: DAC's logo beside the event and the day it was played, small on a
 * chip in the corner of the drawing, or large under the answer of a round drawn on paper.
 */
const RoundStamp = ({
	eventName,
	day,
	size,
}: RoundStampProps) => (
	<div className={classNames('round-stamp', `is-${size}`)}>
		<Media
			variant="plain"
			src="/media/dac-logo-cutout.svg"
			alt="DAC"
			size={LOGO_SIZES[size]}
			ratio="1by1"
			mode="fit"
		/>
		<p className={classNames('body', TEXT_SIZES[size], 'round-stamp-event')}>
			{eventName && <strong>{eventName}</strong>}
			<span className="round-stamp-day">{day}</span>
		</p>
	</div>
);

export default RoundStamp;
