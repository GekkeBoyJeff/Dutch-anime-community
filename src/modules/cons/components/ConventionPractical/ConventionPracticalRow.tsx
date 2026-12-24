import type { ReactNode } from 'react';

import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Title from '@/materials/basics/Title/Title';

export type ConventionPracticalRowProps = {
	// The icon before the name: a car for "Parkeren en ov".
	icon: IconName;
	// The name: "Parkeren en ov".
	title: string;
	// What the row holds: its lines, the place with its route, the files, or who to ask.
	children: ReactNode;
};

/**
 * ConventionPracticalRow is one row of ConventionPractical: an icon and a name on the left, and what it holds on the
 * right, with a line above it. On a phone the name stands over what it holds.
 */
const ConventionPracticalRow = ({
	icon,
	title,
	children,
}: ConventionPracticalRowProps) => (
	<section className="convention-practical-row">
		<Columns>
			<Column
				span={{
					default: 12,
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
					default: 12,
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
