// ConventionMore is "Meer" on a convention's page on a phone, where its row of tabs has no room for every part: the
// parts without a tab of their own there, each a row with how many it holds, that opens the part.

import type { IconName } from '@/materials/basics/Icon/Icon';
import ListItem from '@/materials/basics/ListItem/ListItem';
import Card from '@/materials/components/Card/Card';
import type { HeaderTab } from '@/materials/dashboard/DashboardHeader/DashboardHeader';

// A part as its tab names it from the tablet up, with what its row says besides.
export type ConventionMoreItem = HeaderTab & {
	// The icon at the start of the row.
	icon: IconName;
	// The line under the name: "Per editie; de plattegrond en de handleiding".
	sub: string;
};

export type ConventionMoreProps = {
	// The parts, in the order of their tabs.
	items: ConventionMoreItem[];
};

const ConventionMore = ({ items }: ConventionMoreProps) => (
	<Card
		variant="filled"
		className="convention-more"
	>
		{items.map((item) => (
			<ListItem
				key={item.url}
				icon={item.icon}
				title={item.label}
				sub={item.sub}
				tag={item.count === undefined
					? undefined
					: {
						value: String(item.count),
						tone: 'count',
					}}
				trailingIcon="chevron-right"
				url={item.url}
			/>
		))}
	</Card>
);

export default ConventionMore;
