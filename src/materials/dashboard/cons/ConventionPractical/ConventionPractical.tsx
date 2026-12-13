// ConventionPractical is a convention's "Praktisch" as it is read: a line on top that says where the con is or where
// Praktisch comes from, with one button at its end, and under it the parts in two columns, each with its icon, its
// title, a tag at the end of the title and its lines.

import Button from '@/materials/basics/Button/Button';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Meta from '@/materials/basics/Meta/Meta';
import Stack from '@/materials/basics/Stack/Stack';
import Tag from '@/materials/basics/Tag/Tag';
import type { TagProps } from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import FactList from '@/materials/components/FactList/FactList';
import type { Fact } from '@/materials/components/FactList/FactList';

// One part of Praktisch as it is shown.
export type PracticalPart = {
	// Its row, as the key of its part.
	id: number;
	// "Parkeren en ov".
	title: string;
	// The icon before the title: a car for "Parkeren en ov".
	icon: IconName;
	// Its lines: "Auto" with "P1 Jaarbeurs; parkeerkaart nodig".
	facts: Fact[];
	// At the end of the title, such as "Staff ziet dit" for a part the staff reads. Defaults to none.
	tag?: TagProps;
};

export type ConventionPracticalProps = {
	// The icon in front of the line on top.
	icon: IconName;
	// The line on top: "Jaarbeurs Utrecht · Jaarbeursplein 6, Utrecht".
	text: string;
	// One button at the end of the line on top, such as "Aanpassen", drawn small and outlined. Defaults to none.
	action?: ButtonProps;
	// The parts, in their order: the first half in the left column, the rest in the right one, and on a phone one
	// under the other. With none, only the line on top shows.
	items: PracticalPart[];
};

const ConventionPractical = ({
	icon,
	text,
	action,
	items,
}: ConventionPracticalProps) => {
	// The parts read down the left column first, then down the right one, so a long part leaves no gap beside it.
	const leftCount = Math.ceil(items.length / 2);
	const columns = [items.slice(0, leftCount), items.slice(leftCount)];

	return (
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
					{columns.map((parts) => parts.length > 0 && (
						<Column
							key={parts[0]?.id}
							span={{
								default: 12,
								desktop: 6,
							}}
						>
							<Stack>
								{parts.map((part) => (
									<section
										key={part.id}
										className="convention-practical-part"
									>
										<div className="convention-practical-head">
											<Icon name={part.icon} />
											<Title
												text={part.title}
												size={4}
												element="h2"
											/>
											{part.tag && <Tag {...part.tag} />}
										</div>
										<FactList
											variant="strong-value"
											items={part.facts}
										/>
									</section>
								))}
							</Stack>
						</Column>
					))}
				</Columns>
			)}
		</Stack>
	);
};

export default ConventionPractical;
