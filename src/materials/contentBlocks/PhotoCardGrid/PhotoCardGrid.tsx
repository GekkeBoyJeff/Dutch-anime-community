// PhotoCardGrid is the "Fotokaarten" block: a head above tall photo cards, four in a row on a desktop, each with a
// small line and a title on the photo, and when it has them facts and buttons under the photos. Such as the last
// meetups (Agenda), what you do at the stand (Op de con, Home) or what DAC does (Home, Community). A tablet and a phone
// scroll through the cards sideways.

import Actions from '@/materials/basics/Actions/Actions';
import type { Action } from '@/materials/basics/Actions/Actions';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Container from '@/materials/basics/Container/Container';
import type { MediaProps } from '@/materials/basics/Media/Media';
import Section from '@/materials/basics/Section/Section';
import type { Colorset } from '@/materials/basics/Section/Section';
import Tag from '@/materials/basics/Tag/Tag';
import PhotoCard from '@/materials/components/PhotoCard/PhotoCard';
import type { PhotoPlaceholderName } from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';
import SectionHead from '@/materials/components/SectionHead/SectionHead';
import type { SectionHeadProps } from '@/materials/components/SectionHead/SectionHead';

// One photo card, as the page editor stores it.
export type PhotoCardGridItem = {
	// What the photo is of: 'Spelletjesmiddag'.
	title: string;
	// The small line with the title: where or when ('Za 25 oktober · Den Haag'), or the scene ('Elke week op
	// Discord.'). Defaults to none.
	line?: string;
	// The photo that fills the card. Defaults to none.
	media?: MediaProps;
	// What fills the card when there is no photo (see PhotoPlaceholder): a TV for something online, or Amelia. Defaults
	// to the grey frame.
	placeholder?: PhotoPlaceholderName;
	// Where the card leads. The whole card is the link. Defaults to none.
	url?: string;
};

export type PhotoCardGridProps = {
	// The section's colour, one of the colorsets. Defaults to White ('white').
	colorset?: Colorset;
	// The head above the photos (see SectionHeadProps): a word above the title, one sentence with a full stop, an intro
	// and a link to more. Defaults to none.
	heading?: SectionHeadProps;
	// The heading level of the block's title: 1 when the block opens the page, so its title is the page's only <h1>; 2
	// lower on a page. The page sets it from the block's place (PageBlocks). Defaults to 2.
	level?: 1 | 2;
	// Puts the words at the top of every card in body size, the title with an arrow, as for what DAC does on Home.
	// Defaults to false: a small line and a title at the bottom.
	isTextOnTop?: boolean;
	// The cards. Four fit in a row on a desktop. Defaults to none.
	items?: PhotoCardGridItem[];
	// Where the cards come from: 'own', the cards in items, or 'pastEvents', the newest events that took place, each
	// with the main photo of its report and a link to it (loadPastEventCards fills them in when the site is built).
	// Defaults to 'own'.
	source?: 'own' | 'pastEvents';
	// Short facts as tags under the photos: 'Za 21 en zo 22 november', 'Fan Village, hal 7'. Defaults to none.
	facts?: string[];
	// The buttons beside the facts, the main one first ('Ik ga ook'). Buttons without a variant are 'primary'. Defaults
	// to none.
	actions?: Action[];
	// An id, so a link can jump to the block: 'geweest' for the past meetups on the agenda page. Defaults to none.
	id?: string;
};

const PhotoCardGrid = ({
	colorset = 'white',
	heading,
	level = 2,
	isTextOnTop = false,
	items = [],
	facts = [],
	actions = [],
	id,
}: PhotoCardGridProps) => {
	return (
		<Section
			colorset={colorset}
			id={id}
			className="photo-card-grid"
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
						default: 74,
						tablet: 39,
					}}
				>
					{items.map((item) => (
						<Column
							key={`${item.title} ${item.line ?? ''}`}
							span={{
								default: 12,
								desktop: 3,
							}}
						>
							<PhotoCard
								title={item.title}
								line={item.line}
								media={item.media}
								placeholder={item.placeholder}
								url={item.url}
								isTextOnTop={isTextOnTop}
							/>
						</Column>
					))}
				</Columns>

				{(facts.length > 0 || actions.length > 0) && (
					<div className="photo-card-grid-foot">
						{facts.length > 0 && (
							<div className="photo-card-grid-facts">
								{facts.map((fact) => (
									<Tag
										key={fact}
										value={fact}
									/>
								))}
							</div>
						)}
						<Actions actions={actions} />
					</div>
				)}
			</Container>
		</Section>
	);
};

export default PhotoCardGrid;
