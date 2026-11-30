// List is a list of rows, such as the evenings that happen on Discord every week. Each row is a ListItem, which also
// brings the hover and the focus, so the list itself only stacks them close together, or puts them side by side on a
// desktop.

import { classNames } from '@/lib/classNames';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import ListItem from '@/materials/basics/ListItem/ListItem';
import type { ListItemProps } from '@/materials/basics/ListItem/ListItem';

export type ListProps = {
	// The rows, each a list item: a title, a line under it, an icon and where it leads. Defaults to none.
	items?: ListItemProps[];
	// Puts the rows side by side, three to a row, from the desktop up ("Elke week" on "Agenda" and "Community"). On a
	// tablet and a phone they always stack. Defaults to false.
	hasColumns?: boolean;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

const List = ({
	items = [],
	hasColumns = false,
	className,
}: ListProps) => {
	return (
		<Columns className={classNames('list', className)}>
			{items.map((item) => (
				<Column
					key={item.title}
					span={{
						default: 12,
						desktop: hasColumns ? 4 : 12,
					}}
				>
					<ListItem {...item} />
				</Column>
			))}
		</Columns>
	);
};

export default List;
