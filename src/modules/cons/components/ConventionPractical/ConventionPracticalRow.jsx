import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Icon from '@/materials/basics/Icon/Icon';
import Title from '@/materials/basics/Title/Title';

/**
 * ConventionPracticalRow is one row of ConventionPractical: an icon and a name on the left, and what it holds on the
 * right, with a line above it. On a phone the name stands over what it holds.
 */
const ConventionPracticalRow = ({
	// The icon before the name: a car for "Parkeren en ov".
	icon,
	// The name: "Parkeren en ov".
	title,
	// What the row holds: its lines, the place with its route, the files, or who to ask.
	children,
}) => (
	<section className="convention-practical-row">
		<Columns>
			<Column
				span={{
					tablet: 4,
					desktop: 3,
				}}
			>
				<div className="convention-practical-row-head">
					<Icon name={icon} />
					<Title
						text={title}
						size="card"
						element="h2"
					/>
				</div>
			</Column>
			<Column
				span={{
					tablet: 8,
					desktop: 9,
				}}
			>
				{children}
			</Column>
		</Columns>
	</section>
);

export default ConventionPracticalRow;
