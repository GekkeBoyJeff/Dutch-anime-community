import { classNames } from '@/lib/classNames';
import { MAX_HINTS } from '@/modules/pictionary/lib/hintShape';

/**
 * HintCount is how many of an anime's own hints are written in Anime Pictionary: three dots, one filled per hint, and
 * "1 van 3 hints".
 */
const HintCount = ({
	// How many hints are written, from 0 to 3.
	value,
}) => (
	<span className="hint-count">
		{Array.from({ length: MAX_HINTS }, (_, index) => (
			<span
				key={index}
				className={classNames('hint-count-dot', index < value && 'is-filled')}
			/>
		))}
		<span className="body is-small hint-count-text">{`${value} van ${MAX_HINTS} hints`}</span>
	</span>
);

export default HintCount;
