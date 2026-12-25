import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Container from '@/materials/basics/Container/Container';
import Section from '@/materials/basics/Section/Section';
import Title from '@/materials/basics/Title/Title';
import SectionHead from '@/materials/components/SectionHead/SectionHead';

// The two-digit number in front of an item: 1 becomes '01'.
const formatItemNumber = (index) => {
	return String(index + 1).padStart(2, '0');
};

/**
 * NumberedList is the "Genummerde lijst" block: a head with a numbered list under it, two to a row from the tablet up,
 * each item a short title and a sentence on a hairline, such as the house rules on "Regels en veiligheid".
 */
const NumberedList = ({
	// The section's colour, one of the colorsets. Defaults to White ('white').
	colorset = 'white',
	// The head above the list (see SectionHead): a word above the title, one sentence with a full stop ('Iedereen
	// moet zich hier veilig voelen.') and an intro under it.
	heading,
	// The heading level of the title: 1 when the block opens the page (Regels en veiligheid), so its title is the page's
	// only <h1>; 2 for a section lower on a page. The page sets it from the block's place (PageBlocks). Defaults to 2.
	level = 2,
	// The items of the list, numbered in this order.
	// title: The item itself, short: 'Wees aardig'.
	// text: One sentence on what it means: 'Geen gescheld, pesten of buitensluiten. Ook niet als grap.'.
	items = [],
}) => {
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
				/>

				<Columns>
					{items.map((item, index) => (
						<Column
							key={item.title}
							span={{ tablet: 6 }}
						>
							<span className="body is-caption numbered-list-number">{formatItemNumber(index)}</span>
							<div>
								<Title
									value={item.title}
									size={4}
									element="p"
								/>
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
