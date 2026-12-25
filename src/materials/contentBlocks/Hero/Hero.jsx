import { classNames } from '@/lib/classNames';
import Actions from '@/materials/basics/Actions/Actions';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Container from '@/materials/basics/Container/Container';
import Content from '@/materials/basics/Content/Content';
import Media from '@/materials/basics/Media/Media';
import Section from '@/materials/basics/Section/Section';
import Title from '@/materials/basics/Title/Title';

import NextConCard from './NextConCard/NextConCard';

// The widest the photo is drawn per screen width: as wide as the page.
const IMAGE_SIZE = {
	default: 736,
	tablet: 1232,
	desktop: 1504,
};
// The shape of the section with key figures, whose height follows the words, measured on the site, and without them,
// where it is at least 600, 560 and 640 high: the browser takes a file as wide as that shape needs.
const FIGURES_RATIO = {
	default: '4by3',
	tablet: '16by9',
	desktop: '16by7',
};
const WORDS_RATIO = {
	default: '2by3',
	tablet: '4by3',
	desktop: '9by4',
};
// The point of the photo that stays in view on Home: the people stand right of the centre, under the words on the left.
const FIGURES_CROP = {
	default: '45% 0%',
	tablet: '55% 20%',
	desktop: '60% 35%',
};

/**
 * Hero is the "Kop op een foto" block: the opening of a page with its photo behind it and the words on it at the
 * bottom: a word above the title, the title, the intro, the buttons and maybe key figures (Home, the words on the
 * left). Without figures the title is larger with the intro beside it. With a next con, that con stands as a white bar
 * under the words, in the photo; on a phone as a white tile under the photo.
 */
const Hero = ({
	// The section's colour, one of the colorsets, for a hero without a photo. Defaults to Plum ('dark').
	colorset = 'dark',
	// The word above the title: the word from the menu ('Community'), or on Home the name ('Dutch Anime Community · de
	// grootste van Nederland').
	label,
	// The page's main title, the largest text on the page. May contain a <br> to choose where it breaks.
	title,
	// The heading level of the block's title: 1 when the block opens the page, so its title is the page's only <h1>; 2
	// lower on a page. The page sets it from the block's place (PageBlocks). Defaults to 1.
	level = 1,
	// One or two sentences under or beside the title.
	intro,
	// The buttons under the intro: a primary one, then 'outline-on-photo'. The rest default to 'secondary'. Defaults to
	// none.
	actions = [],
	// Up to four fixed key figures under the buttons, such as "4.500+ leden", never a live counter. With them the words
	// stand under each other on the left.
	// value: The number, e.g. "4.500+".
	// label: What it counts, e.g. "leden".
	items = [],
	// The photo behind the whole section, loaded straight away because the hero opens the page.
	media,
	// The next con DAC goes to, as a white bar under the words, in the photo; on a phone under the photo.
	nextCon,
}) => {
	const hasFigures = items.length > 0;

	return (
		<Section
			colorset={colorset}
			size="s"
			className={classNames('hero', hasFigures && 'has-figures', media?.src && 'has-photo', nextCon?.title && 'has-next-con')}
		>
			{media?.src && (
				<Media
					{...media}
					isEager
					size={IMAGE_SIZE}
					ratio={hasFigures ? FIGURES_RATIO : WORDS_RATIO}
					crop={media.crop ?? (hasFigures ? FIGURES_CROP : undefined)}
				/>
			)}
			{media?.src && (
				<span
					className="hero-shade"
					aria-hidden="true"
				/>
			)}

			<div
				className="hero-words"
				data-colorset={media?.src ? 'dark' : undefined}
			>
				<Container>
					<Columns>
						<Column span={{ desktop: hasFigures ? 6 : 8 }}>
							{label && <p className="body is-caption hero-label">{label}</p>}
							<Title
								value={title}
								size={hasFigures ? 1 : 'display'}
								element={`h${level}`}
							/>
						</Column>
						<Column
							span={{
								tablet: hasFigures ? 12 : 8,
								desktop: hasFigures ? 12 : 4,
							}}
						>
							<div className="hero-intro">
								{intro && (
									<Content
										value={intro}
										size={hasFigures ? 'standard' : 'large'}
									/>
								)}
								<Actions
									actions={actions}
									defaultVariant="secondary"
								/>
								{hasFigures && (
									<dl className="hero-figures">
										{items.map((figure) => (
											<div
												key={figure.label}
												className="hero-figure"
											>
												<dt className="body is-caption hero-figure-label">{figure.label}</dt>
												<dd className="hero-figure-value">{figure.value}</dd>
											</div>
										))}
									</dl>
								)}
							</div>
						</Column>
					</Columns>
				</Container>
			</div>

			{nextCon?.title && (
				<div
					className="hero-next-con"
					data-colorset="white"
				>
					<Container>
						<NextConCard {...nextCon} />
					</Container>
				</div>
			)}
		</Section>
	);
};

export default Hero;
