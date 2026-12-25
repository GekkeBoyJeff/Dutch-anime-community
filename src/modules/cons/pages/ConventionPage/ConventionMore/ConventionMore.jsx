import Card from '@/materials/components/Card/Card';
import ListItem from '@/materials/components/ListItem/ListItem';

/**
 * ConventionMore is "Meer" on a convention's page on a phone, where its row of tabs has no room for every part: the
 * parts without a tab of their own there, each a row with how many it holds, that opens the part.
 */
const ConventionMore = ({
	// The parts, in the order of their tabs, each as its tab names it from the tablet up (its label, url and count, as
	// in the tabs of DashboardHeader) with what its row says besides:
	// icon: The icon at the start of the row.
	// sub: The line under the name: "Per editie; de plattegrond en de handleiding".
	items,
}) => (
	<Card variant="filled">
		<ul>
			{items.map((item) => (
				<ListItem
					key={item.url}
					mark={{ icon: item.icon }}
					title={item.label}
					count={item.count}
					sub={item.sub}
					trailingIcon="chevron-right"
					url={item.url}
				/>
			))}
		</ul>
	</Card>
);

export default ConventionMore;
