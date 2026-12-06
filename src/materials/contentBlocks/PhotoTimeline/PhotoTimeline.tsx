// PhotoTimeline is the "Tijdlijn met foto’s" block: moments on a dotted line, each with its year, a tilted photo and
// one sentence, such as how DAC grew on Over DAC. The line ends in an open point for the year that is still being
// written.

import { classNames } from '@/lib/classNames';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Container from '@/materials/basics/Container/Container';
import Media from '@/materials/basics/Media/Media';
import type { MediaProps } from '@/materials/basics/Media/Media';
import Section from '@/materials/basics/Section/Section';
import type { Colorset } from '@/materials/basics/Section/Section';
import PhotoPlaceholder from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';
import type { PhotoPlaceholderName } from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';
import SectionHead from '@/materials/components/SectionHead/SectionHead';
import type { SectionHeadProps } from '@/materials/components/SectionHead/SectionHead';

// One moment in the history of DAC.
export type PhotoTimelineMoment = {
	// A photo of the moment. Defaults to none.
	media?: MediaProps;
	// What shows for the years before there were photos (see PhotoPlaceholder): a TV for the online years, or Amelia
	// (the DAC mascot). Defaults to the grey frame.
	placeholder?: PhotoPlaceholderName;
	// The year: '2019'.
	year: string;
	// What happened, in one sentence.
	text: string;
};

export type PhotoTimelineProps = {
	// The section head: label, title and intro ('Zo zijn we gegroeid.').
	heading?: SectionHeadProps;
	// The heading level of the block's title: 1 when the block opens the page, so its title is the page's only <h1>; 2
	// lower on a page. The page sets it from the block's place (PageBlocks). Defaults to 2.
	level?: 1 | 2;
	// The moments, oldest first. Every moment is a row, so more moments make the line longer. Defaults to none.
	items?: PhotoTimelineMoment[];
	// The section's colour, one of the five colorsets. Defaults to White ('white').
	colorset?: Colorset;
};

// The width a photo is drawn in its print, measured on the site.
const IMAGE_SIZE = 240;

const PhotoTimeline = ({
	heading,
	level = 2,
	items = [],
	colorset = 'white',
}: PhotoTimelineProps) => {
	const nextYear = Number(items.at(-1)?.year) + 1;

	return (
		<Section
			colorset={colorset}
			className="photo-timeline"
		>
			<Container>
				{heading && (
					<SectionHead
						{...heading}
						level={level}
					/>
				)}

				<ol className="photo-timeline-line">
					{items.map((moment, index) => (
						<li
							key={`${moment.year}-${index}`}
							className={classNames('photo-timeline-moment', index % 2 === 1 && 'is-flipped')}
						>
							<span
								className="photo-timeline-dot"
								aria-hidden="true"
							/>
							<Columns>
								<Column
									span={{
										default: 12,
										tablet: 6,
									}}
									className="photo-timeline-when"
								>
									<p className="photo-timeline-year">{moment.year}</p>
								</Column>
								<Column
									span={{
										default: 12,
										tablet: 6,
									}}
									className="photo-timeline-what"
								>
									<span className="photo-timeline-print">
										{moment.media?.src ? (
											<Media
												{...moment.media}
												size={IMAGE_SIZE}
												ratio="4by3"
											/>
										) : (
											<PhotoPlaceholder
												name={moment.placeholder}
												size={IMAGE_SIZE}
												ratio="4by3"
											/>
										)}
									</span>
									<p className="body is-large photo-timeline-text">{moment.text}</p>
								</Column>
							</Columns>
						</li>
					))}
					{Number.isFinite(nextYear) && (
						<li className="photo-timeline-moment is-end">
							<span
								className="photo-timeline-dot"
								aria-hidden="true"
							/>
							<p className="body is-large photo-timeline-next">
								<strong>{nextYear}</strong>
								{' · '}
								<span>wordt nog geschreven</span>
							</p>
						</li>
					)}
				</ol>
			</Container>
		</Section>
	);
};

export default PhotoTimeline;
