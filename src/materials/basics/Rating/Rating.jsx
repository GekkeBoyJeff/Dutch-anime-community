import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';

/**
 * Rating is a score shown as a row of stars, such as 4.5 out of 5.
 */
const Rating = ({
	value,
	max = 5,
	ariaLabel,
}) => {
	const score = Math.min(Math.max(value, 0), max);
	const wholeStars = Math.floor(score);
	const hasHalfStar = score > wholeStars;

	// role="img" makes screen readers read the one label instead of every star.
	return (
		<span
			role="img"
			aria-label={ariaLabel ?? `${value}/${max}`}
			className="rating"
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
