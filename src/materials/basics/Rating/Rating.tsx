import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';

export type RatingProps = {
	// The score, from 0 to max. Anything between two whole stars shows as a half star, so 4.1 and 4.7
	// both show four and a half.
	value: number;
	// How many stars there are. Defaults to 5.
	max?: number;
	// The score in words for screen readers, e.g. '4 out of 5 stars'. Defaults to '{value}/{max}'.
	ariaLabel?: string;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

/**
 * Rating is a score shown as a row of stars, such as 4.5 out of 5.
 */
const Rating = ({
	value,
	max = 5,
	ariaLabel,
	className,
}: RatingProps) => {
	const score = Math.min(Math.max(value, 0), max);
	const wholeStars = Math.floor(score);
	const hasHalfStar = score > wholeStars;

	// role="img" makes screen readers read the one label instead of every star.
	return (
		<span
			role="img"
			aria-label={ariaLabel ?? `${value}/${max}`}
			className={classNames('rating', className)}
		>
			{Array.from({ length: max }, (_, index) => {
				const isFull = index < wholeStars;
				const isHalf = index === wholeStars && hasHalfStar;

				return (
					<span
						key={index}
						className="rating-star"
					>
						<Icon name="star" />
						{(isFull || isHalf) && (
							<span className={classNames('rating-fill', isHalf && 'is-half')}>
								<Icon name="star" />
							</span>
						)}
					</span>
				);
			})}
		</span>
	);
};

export default Rating;
