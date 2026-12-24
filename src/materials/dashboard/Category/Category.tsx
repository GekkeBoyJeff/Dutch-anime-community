import { classNames } from '@/lib/classNames';

// The colour of a category's square. It only tells categories apart; it never means good or bad.
export type CategoryColor = 'purple' | 'blue' | 'yellow' | 'teal' | 'pink' | 'green' | 'grey' | 'light-grey';

export type CategoryProps = {
	// The name of the category ("Materiaal").
	value: string;
	// The colour of its square (see CategoryColor).
	color: CategoryColor;
	// Extra classes on the root element.
	className?: string;
};

/**
 * Category is the kind of a cost, an income or a message, as a small coloured square and a word ("Standhuur", "Reizen",
 * "Ko-fi"). The same category always has the same colour, so a long list of costs can be read at a glance.
 */
const Category = ({
	value,
	color,
	className,
}: CategoryProps) => {
	return (
		<span className={classNames('category', `is-${color}`, className)}>
			<span
				className="category-square"
				aria-hidden="true"
			/>
			{value}
		</span>
	);
};

export default Category;
