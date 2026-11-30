// NumberedList is the "Genummerde lijst" block: a head with a numbered list under it, two to a row from the tablet up,
// each item a short title and a sentence on a hairline, such as the house rules on "Regels en veiligheid".

import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Container from '@/materials/basics/Container/Container';
import Section from '@/materials/basics/Section/Section';
import type { Colorset } from '@/materials/basics/Section/Section';
import SectionHead from '@/materials/components/SectionHead/SectionHead';
import type { SectionHeadProps } from '@/materials/components/SectionHead/SectionHead';

// One item of the list.
export type NumberedListItem = {
	// The item itself, short: 'Wees aardig'.
	title: string;
	// One sentence on what it means: 'Geen gescheld, pesten of buitensluiten. Ook niet als grap.'.
	text: string;
};

export type NumberedListProps = {
	// The section's colour, one of the five colorsets. Defaults to White ('white').
	colorset?: Colorset;
	// The head above the list (see SectionHeadProps): a word above the title, one sentence with a full stop ('Iedereen
	// moet zich hier veilig voelen.') and an intro under it.
	heading: SectionHeadProps;
	// The heading level of the title: 1 when the block opens the page (Regels en veiligheid), so its title is the page's
	// only <h1>; 2 for a section lower on a page. The page sets it from the block's place (PageBlocks). Defaults to 2.
	level?: 1 | 2;
	// The items, numbered in this order. Defaults to none.
	items?: NumberedListItem[];
};

// The two-digit number in front of an item: 1 becomes '01'.
const formatItemNumber = (index: number): string => {
	return String(index + 1).padStart(2, '0');
};

const NumberedList = ({
	colorset = 'white',
	heading,
	level = 2,
	items = [],
}: NumberedListProps) => {
	return (
		<Section
			element={level === 1 ? 'header' : 'section'}
			colorset={colorset}
			className="numbered-list"
		>
			<Container>
				<SectionHead
					{...heading}
					level={level}
					className="numbered-list-head"
				/>

				<Columns className="numbered-list-items">
					{items.map((item, index) => (
						<Column
							key={item.title}
							span={{
								default: 12,
								tablet: 6,
							}}
							className="numbered-list-item"
						>
							<span className="body is-caption numbered-list-number">{formatItemNumber(index)}</span>
							<div>
								<p className="title is-h4">{item.title}</p>
								<p className="body numbered-list-text">{item.text}</p>
							</div>
						</Column>
					))}
				</Columns>
			</Container>
		</Section>
	);
};

export default NumberedList;
