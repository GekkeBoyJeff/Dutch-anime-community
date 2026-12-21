// Hero is the "Kop op een foto" block: the opening section of a page with its photo behind the whole section and the
// words on it at the bottom: a word above the title, the title, the intro, the buttons and maybe key figures. With key
// figures (Home) the words stand in the bottom left under each other and the photo darkens from the left; without them
// (the info pages) the title is larger, the intro stands beside it and the photo darkens towards the bottom. The intro,
// the buttons and the figures share one column, which with figures is too wide to stand beside the title.

import { classNames } from '@/lib/classNames';
import type { Responsive } from '@/lib/responsive';
import Actions from '@/materials/basics/Actions/Actions';
import type { Action } from '@/materials/basics/Actions/Actions';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Container from '@/materials/basics/Container/Container';
import Content from '@/materials/basics/Content/Content';
import Media from '@/materials/basics/Media/Media';
import type { MediaProps, MediaRatio, MediaSize } from '@/materials/basics/Media/Media';
import Section from '@/materials/basics/Section/Section';
import type { Colorset } from '@/materials/basics/Section/Section';
import Title from '@/materials/basics/Title/Title';

// A key figure under the buttons, e.g. "4.500+ leden".
export type HeroFigure = {
	// The number, e.g. "4.500+".
	value: string;
	// What it counts, e.g. "leden".
	label: string;
};

export type HeroProps = {
	// The section's colour, one of the colorsets, for a hero without a photo. Defaults to Plum ('dark').
	colorset?: Colorset;
	// The word above the title: the word from the menu ('Community'), or on Home the name ('Dutch Anime Community · de
	// grootste van Nederland'). Defaults to none.
	label?: string;
	// The page's main title, the largest text on the page. May contain a <br> to choose where it breaks.
	title: string;
	// The heading level of the block's title: 1 when the block opens the page, so its title is the page's only <h1>; 2
	// lower on a page. The page sets it from the block's place (PageBlocks). Defaults to 1.
	level?: 1 | 2;
	// One or two sentences under or beside the title. Defaults to none.
	intro?: string;
	// The buttons under the intro: a primary one, then 'outline-on-photo'. The rest default to 'secondary'. Defaults to
	// none.
	actions?: Action[];
	// Up to four fixed key figures under the buttons, never a live counter. With them the words stand under each other on
	// the left. Defaults to none.
	items?: HeroFigure[];
	// The photo behind the whole section, loaded straight away because the hero opens the page. Defaults to none.
	media?: MediaProps;
};

// The widest the photo is drawn per screen width: as wide as the page.
const IMAGE_SIZE: MediaSize = {
	default: 736,
	tablet: 1232,
	desktop: 1504,
};
// The shape of the section with key figures, whose height follows the words, measured on the site, and without them,
// where it is at least 600, 560 and 640 high: the browser takes a file as wide as that shape needs.
const FIGURES_RATIO: Responsive<MediaRatio> = {
	default: '4by3',
	tablet: '16by9',
	desktop: '16by7',
};
const WORDS_RATIO: Responsive<MediaRatio> = {
	default: '2by3',
	tablet: '4by3',
	desktop: '9by4',
};
// The point of the photo that stays in view on Home: the people stand right of the centre, under the words on the left.
const FIGURES_CROP: Responsive<string> = {
	default: '45% 0%',
	tablet: '55% 20%',
	desktop: '60% 35%',
};

const Hero = ({
	colorset = 'dark',
	label,
	title,
	level = 1,
	intro,
	actions = [],
	items = [],
	media,
}: HeroProps) => {
	const hasFigures = items.length > 0;

	return (
		<Section
			colorset={colorset}
			size="s"
			className={classNames('hero', hasFigures && 'has-figures', media?.src && 'has-photo')}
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
						<Column
							span={{
								default: 12,
								desktop: hasFigures ? 6 : 8,
							}}
						>
							{label && <p className="body is-caption hero-label">{label}</p>}
							<Title
								value={title}
								size={hasFigures ? 1 : 'display'}
								element={`h${level}`}
							/>
						</Column>
						<Column
							span={{
								default: 12,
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
		</Section>
	);
};

export default Hero;
