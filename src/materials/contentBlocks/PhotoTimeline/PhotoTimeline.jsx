import { classNames } from '@/lib/classNames';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Container from '@/materials/basics/Container/Container';
import Section from '@/materials/basics/Section/Section';
import PhotoPlaceholder from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';
import SectionHead from '@/materials/components/SectionHead/SectionHead';

// The width a photo is drawn in its print, measured on the site.
const IMAGE_SIZE = 240;

/**
 * PhotoTimeline is the "Tijdlijn met foto’s" block: moments on a dotted line, each with its year, a tilted photo and
 * one sentence, such as how DAC grew on Over DAC. The line ends in an open point for the year that is still being
 * written.
 */
const PhotoTimeline = ({
	// The section head: label, title and intro ('Zo zijn we gegroeid.').
	heading,
	// The heading level of the block's title: 1 when the block opens the page, so its title is the page's only <h1>; 2
	// lower on a page. The page sets it from the block's place (PageBlocks). Defaults to 2.
	level = 2,
	// The moments in the history of DAC, oldest first. Every moment is a row, so more moments make the line longer.
	// media: A photo of the moment.
	// placeholder: The name of the PhotoPlaceholder that shows for the years before there were photos: a TV for the
	//   online years, or Amelia (the DAC mascot). Defaults to the grey frame.
	// year: The year: '2019'.
	// text: What happened, in one sentence.
	items = [],
	// The section's colour, one of the colorsets. Defaults to White ('white').
	colorset = 'white',
}) => {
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
									span={{ tablet: 6 }}
									className="photo-timeline-when"
								>
									<p className="photo-timeline-year">{moment.year}</p>
								</Column>
								<Column
									span={{ tablet: 6 }}
									className="photo-timeline-what"
								>
									<span className="photo-timeline-print">
										<PhotoPlaceholder
											media={moment.media}
											name={moment.placeholder}
											size={IMAGE_SIZE}
											ratio="4by3"
										/>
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
