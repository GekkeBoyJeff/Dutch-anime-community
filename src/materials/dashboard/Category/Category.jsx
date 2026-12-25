import { classNames } from '@/lib/classNames';

/**
 * Category is the kind of a cost, an income or a message, as a small coloured square and a word ("Standhuur", "Reizen",
 * "Ko-fi"). The same category always has the same colour, so a long list of costs can be read at a glance.
 */
const Category = ({
	value,
	color,
	className,
}) => {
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
