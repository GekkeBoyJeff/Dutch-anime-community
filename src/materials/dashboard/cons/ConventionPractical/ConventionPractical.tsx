// ConventionPractical is a convention's "Praktisch" as it is read: a line on top that says where the con is, with one
// button at its end, and under it each part as a card with its title, a tag beside it and its lines.

import Button from '@/materials/basics/Button/Button';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Meta from '@/materials/basics/Meta/Meta';
import Stack from '@/materials/basics/Stack/Stack';
import Tag from '@/materials/basics/Tag/Tag';
import type { TagProps } from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import Card from '@/materials/components/Card/Card';
import FactList from '@/materials/components/FactList/FactList';
import type { Fact } from '@/materials/components/FactList/FactList';

// One part of Praktisch as it is shown.
export type PracticalPart = {
	// Its row, as the key of its card.
	id: number;
	// "Parkeren en ov".
	title: string;
	// Its lines: "Auto" with "P1 Jaarbeurs; parkeerkaart nodig".
	facts: Fact[];
	// Beside the title, such as "Staff ziet dit" for a part the staff reads. Defaults to none.
	tag?: TagProps;
};

export type ConventionPracticalProps = {
	// The icon in front of the line on top.
	icon: IconName;
	// The line on top: "Jaarbeurs Utrecht · Jaarbeursplein 6, Utrecht".
	text: string;
	// One button at the end of the line on top, such as "Aanpassen", drawn small and outlined. Defaults to none.
	action?: ButtonProps;
	// The parts, in their order. With none, only the line on top shows.
	items: PracticalPart[];
};

const ConventionPractical = ({
	icon,
	text,
	action,
	items,
}: ConventionPracticalProps) => (
	<Stack className="convention-practical">
		<div className="convention-practical-top">
			<Meta
				items={[
					{
						icon,
						text,
					},
				]}
			/>
			{action && (
				<Button
					{...action}
					variant="outline"
					size="small"
				/>
			)}
		</div>
		{items.length > 0 && (
			<Columns>
				{items.map((part) => (
					<Column
						key={part.id}
						span={{
							default: 12,
							desktop: 6,
						}}
					>
						<Card
							variant="outline"
							ariaLabel={part.title}
						>
							<div className="convention-practical-head">
								<Title
									text={part.title}
									size={4}
									element="h2"
								/>
								{part.tag && <Tag {...part.tag} />}
							</div>
							<FactList items={part.facts} />
						</Card>
					</Column>
				))}
			</Columns>
		)}
	</Stack>
);

export default ConventionPractical;
