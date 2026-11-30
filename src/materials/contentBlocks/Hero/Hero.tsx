// Hero is the "Kop op een foto" block: the opening section of a page, such as Home, a low banner with a group photo
// and, in its bottom left, the name, the title, the intro, the buttons and a few key figures. The words stay in the
// dark bottom left and the top stays free, so they never cover a face in the photo.

import type { Responsive } from '@/lib/responsive';
import Actions from '@/materials/basics/Actions/Actions';
import type { Action } from '@/materials/basics/Actions/Actions';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Container from '@/materials/basics/Container/Container';
import Media from '@/materials/basics/Media/Media';
import type { MediaProps, MediaRatio, MediaSize } from '@/materials/basics/Media/Media';
import Section from '@/materials/basics/Section/Section';
import type { Colorset } from '@/materials/basics/Section/Section';
import Title from '@/materials/basics/Title/Title';

// A button in the hero, with an optional shorter text for a phone.
export type HeroAction = Action & {
	// A shorter text for a phone, e.g. "Agenda" for "Bekijk de agenda". Defaults to the normal text.
	phoneValue?: string;
};

// A key figure under the buttons, e.g. "4.500+ leden".
export type HeroFigure = {
	// The number, e.g. "4.500+".
	value: string;
	// What it counts, e.g. "leden".
	label: string;
};

export type HeroProps = {
	// The section's colour, one of the five colorsets. Defaults to Plum ('dark').
	colorset?: Colorset;
	// The name in the pill above the title, next to the logo, e.g. the name of the organisation.
	name: string;
	// The address of the logo image in the pill, light, for on the photo. Without it the pill shows only the text.
	logoUrl?: string;
	// Words after the name in the pill, e.g. "de grootste van Nederland". A phone hides them.
	tagline?: string;
	// The page's main title, the largest text on the page. May contain a <br> to choose where it breaks.
	title: string;
	// The heading level of the block's title: 1 when the block opens the page, so its title is the page's only <h1>; 2
	// lower on a page. The page sets it from the block's place (PageBlocks). Defaults to 1.
	level?: 1 | 2;
	// One or two sentences under the title.
	intro?: string;
	// The buttons under the intro: a primary one, then 'outline-on-photo'. The rest default to 'secondary'.
	actions?: HeroAction[];
	// Up to four fixed key figures under the buttons. Never a live counter.
	items?: HeroFigure[];
	// The group photo behind the whole section, loaded straight away because the hero opens the page. It is darkened on
	// the left and at the bottom so the text stays readable.
	media?: MediaProps;
};

// The photo fills the hero, which is as wide as the page; its height follows the text, so the shape is the one it
// has with a usual amount of text, measured on the site.
const IMAGE_SIZE: MediaSize = {
	default: 736,
	tablet: 1232,
	desktop: 1504,
};
const IMAGE_RATIO: Responsive<MediaRatio> = {
	default: '4by3',
	tablet: '16by9',
	desktop: '16by7',
};
// The point of the photo that stays in view: the people stand right of the centre, under the words on the left.
const IMAGE_CROP: Responsive<string> = {
	default: '45% 0%',
	tablet: '55% 20%',
	desktop: '60% 35%',
};

const Hero = ({
	colorset = 'dark',
	name,
	logoUrl,
	tagline,
	title,
	level = 1,
	intro,
	actions = [],
	items = [],
	media,
}: HeroProps) => {
	// A phone gets its own row of buttons with the shorter texts; CSS shows one row or the other.
	const phoneActions = actions.map((action) => ({
		...action,
		value: action.phoneValue ?? action.value,
	}));

	return (
		<Section
			colorset={colorset}
			className="hero"
		>
			{media?.src && (
				<Media
					{...media}
					isEager
					size={IMAGE_SIZE}
					ratio={IMAGE_RATIO}
					// A point an editor chose in the page editor goes before the hero's own.
					crop={media.crop ?? IMAGE_CROP}
					className="hero-photo"
				/>
			)}
			<span
				className="hero-shade"
				aria-hidden="true"
			/>

			{/* The words stand on the darkened photo, so they keep the light words of Plum whatever the colour of the
				section; without a photo they take the colour of the section. */}
			<div
				className="hero-words"
				data-colorset={media?.src ? 'dark' : undefined}
			>
				<Container>
					<Columns>
						<Column
							span={{
								default: 12,
								desktop: 6,
							}}
						>
							<div className="body is-caption hero-pill">
								{logoUrl && (
									<Media
										variant="plain"
										src={logoUrl}
										alt=""
										size={24}
										ratio="1by1"
										className="hero-logo"
									/>
								)}
								<span>
									{name}
									{tagline && (
										<span className="hero-tagline"> · {tagline}</span>
									)}
								</span>
							</div>
							<Title
								value={title}
								size={1}
								element={`h${level}`}
								className="hero-title"
							/>
							{intro && (
								<p className="body hero-intro">{intro}</p>
							)}
							<Actions
								actions={actions}
								defaultVariant="secondary"
								className="hero-actions is-wide"
							/>
							<Actions
								actions={phoneActions}
								defaultVariant="secondary"
								className="hero-actions is-phone"
							/>
							{items.length > 0 && (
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
						</Column>
					</Columns>
				</Container>
			</div>
		</Section>
	);
};

export default Hero;
