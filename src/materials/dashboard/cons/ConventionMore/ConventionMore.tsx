// ConventionMore is "Meer" on a convention's page on a phone, where its row of tabs has no room for every part: the
// parts without a tab of their own there, each a row with how many it holds, that opens the part.

import { buildCountTag } from '@/lib/buildCountTag';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Card from '@/materials/components/Card/Card';
import ListItem from '@/materials/components/ListItem/ListItem';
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
	<Card variant="filled">
		<ul>
			{items.map((item) => (
				<ListItem
					key={item.url}
					mark={{ icon: item.icon }}
					title={item.label}
					sub={item.sub}
					tag={buildCountTag(item.count)}
					trailingIcon="chevron-right"
					url={item.url}
				/>
			))}
		</ul>
	</Card>
);

export default ConventionMore;
