import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Container from '@/materials/basics/Container/Container';
import Content from '@/materials/basics/Content/Content';
import Icon from '@/materials/basics/Icon/Icon';
import Section from '@/materials/basics/Section/Section';
import Title from '@/materials/basics/Title/Title';
import PhotoPlaceholder from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';
import SectionHead from '@/materials/components/SectionHead/SectionHead';

// The largest a photo is drawn: a column of the grid, measured on the site.
const IMAGE_SIZE = {
	default: 544,
	tablet: 576,
	desktop: 296,
};

/**
 * MediaGrid is the "Beelden met tekst" block: a head above photos in a row of four, each with a title and a sentence
 * under it, and notes under the photos when there are any. Such as what DAC brings to a con ("Voor cons en partners")
 * or what a donation pays for (Steun DAC). A phone swipes through the photos, a tablet shows two to a row.
 */
const MediaGrid = ({
	// The section's colour, one of the colorsets. Defaults to White ('white').
	colorset = 'white',
	// The head above the photos (see SectionHead): a word above the title, one sentence with a full stop and an
	// intro.
	heading,
	// The heading level of the block's title: 1 when the block opens the page, so its title is the page's only <h1>; 2
	// lower on a page. The page sets it from the block's place (PageBlocks). Defaults to 2.
	level = 2,
	// The photos, four in a row on a desktop, each with its title and text.
	// media: The photo. It is cropped to the same shape as the others.
	// placeholder: The name of the PhotoPlaceholder that shows when there is no photo: a TV for something online.
	//   Defaults to the grey frame.
	// title: What it is: 'Een DAC-stand'.
	// text: One or two sentences on it.
	items = [],
	// The notes under the photos, such as how much the team gets, two in a row from the tablet up.
	// figure: A short figure in front of the note: '€0'. Leave it out to show the icon instead.
	// icon: An icon in front of the note, when it has no figure.
	// title: The note in a few words: 'Voor het team'.
	// text: One or two sentences.
	notes = [],
}) => {
	return (
		<Section
			colorset={colorset}
			className="media-grid"
		>
			<Container>
				{heading && (
					<SectionHead
						{...heading}
						level={level}
					/>
				)}

				<Columns
					scroll={{
						default: 77,
					}}
					className="media-grid-items"
				>
					{items.map((item) => (
						<Column
							key={item.title}
							span={{
								tablet: 6,
								desktop: 3,
							}}
						>
							<PhotoPlaceholder
								media={item.media}
								name={item.placeholder}
								size={IMAGE_SIZE}
								ratio="4by3"
							/>
							<Title
								value={item.title}
								size={4}
								element="h3"
							/>
							{item.text && (
								<Content
									value={item.text}
									size="small"
								/>
							)}
						</Column>
					))}
				</Columns>

				{notes.length > 0 && (
					<Columns className="media-grid-notes">
						{notes.map((note) => (
							<Column
								key={note.title}
								span={{ tablet: 6 }}
							>
								{note.figure && (
									<span className="media-grid-note-figure">{note.figure}</span>
								)}
								{!note.figure && note.icon && (
									<span className="media-grid-note-icon">
										<Icon name={note.icon} />
									</span>
								)}
								<div>
									<Title
										value={note.title}
										size={4}
										element="h3"
									/>
									{note.text && (
										<p className="media-grid-note-text">{note.text}</p>
									)}
								</div>
							</Column>
						))}
					</Columns>
				)}
			</Container>
		</Section>
	);
};

export default MediaGrid;
