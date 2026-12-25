import Actions from '@/materials/basics/Actions/Actions';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Container from '@/materials/basics/Container/Container';
import Content from '@/materials/basics/Content/Content';
import Icon from '@/materials/basics/Icon/Icon';
import Section from '@/materials/basics/Section/Section';
import Title from '@/materials/basics/Title/Title';
import SectionHead from '@/materials/components/SectionHead/SectionHead';

// The width of a card per number of columns. Two and four go two to a row on a tablet; three stack until the desktop,
// where a third of the row is wide enough for a card with a button. On a phone the cards always stack.
const COLUMN_SPANS = {
	2: { tablet: 6 },
	3: { desktop: 4 },
	4: {
		tablet: 6,
		desktop: 3,
	},
};

// The two-digit number of a card: the first is '01'.
const formatCardNumber = (index) => {
	return String(index + 1).padStart(2, '0');
};

/**
 * CardGrid is the "Kaarten" block: a head above cards in rows of two, three or four, each with a title, a sentence or
 * two and, when it has one, a mark above the title (its number, an icon or a short code) and a button. Such as what DAC
 * stands for (Over DAC), how to report something (Regels en veiligheid) or the commands of Amelia.
 */
const CardGrid = ({
	// The section's colour, one of the colorsets. Defaults to Paper ('light'), so the white cards stand out.
	colorset = 'light',
	// The head above the cards (see SectionHead): a word above the title, one sentence with a full stop and an
	// intro.
	heading,
	// The heading level of the block's title: 1 when the block opens the page, so its title is the page's only <h1>; 2
	// lower on a page. The page sets it from the block's place (PageBlocks). Defaults to 2.
	level = 2,
	// How many cards stand side by side on a desktop, a key of COLUMN_SPANS, which gives the smaller screens. Defaults
	// to 3.
	columns = 3,
	// Puts the card's place in the list above its title (01, 02, …), for steps that happen in this order. Defaults to
	// false.
	isNumbered = false,
	// The cards, in their order.
	// icon: An icon above the title, in a small rounded square: 'heart-filled'.
	// code: A short code above the title, in a dark chip, such as a command you type to Amelia: '!regels'.
	// title: What the card is about, in a few words: 'Gratis'.
	// text: One or two sentences under the title.
	// action: A button at the bottom of the card: 'Naar #contact-staff'. Without a variant it is 'primary'.
	items = [],
	// An id, so a link can jump to the cards: 'commands' for 'Alle commands' on the Amelia page.
	id,
}) => {
	return (
		<Section
			colorset={colorset}
			id={id}
			className="card-grid"
		>
			<Container>
				{heading && (
					<SectionHead
						{...heading}
						level={level}
					/>
				)}

				<Columns>
					{items.map((item, index) => (
						<Column
							key={item.title}
							span={COLUMN_SPANS[columns]}
						>
							{(isNumbered || item.icon || item.code) && (
								<div className="card-grid-marks">
									{isNumbered && (
										<span className="card-grid-number">{formatCardNumber(index)}</span>
									)}
									{item.icon && (
										<span
											className="card-grid-icon"
											data-colorset="primary"
										>
											<Icon name={item.icon} />
										</span>
									)}
									{item.code && (
										<code
											className="card-grid-code"
											data-colorset="dark"
										>
											{item.code}
										</code>
									)}
								</div>
							)}
							<Title
								value={item.title}
								size={3}
								element="h3"
							/>
							{item.text && (
								<Content
									value={item.text}
									size="standard"
								/>
							)}
							{item.action && <Actions actions={[item.action]} />}
						</Column>
					))}
				</Columns>
			</Container>
		</Section>
	);
};

export default CardGrid;
