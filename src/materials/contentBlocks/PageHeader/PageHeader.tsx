// PageHeader is the "Paginakop" block: the head of an info page (the word from the menu, a one-sentence title and an
// intro) with the page's photo under it and, on "Op de con", the next con in a card. A page never opens with two
// titles, so the photo sits here instead of in a section of its own.

import type { Responsive } from '@/lib/responsive';
import type { Action } from '@/materials/basics/Actions/Actions';
import Button from '@/materials/basics/Button/Button';
import Container from '@/materials/basics/Container/Container';
import DateTile from '@/materials/basics/DateTile/DateTile';
import Media from '@/materials/basics/Media/Media';
import type { MediaProps, MediaRatio, MediaSize } from '@/materials/basics/Media/Media';
import Section from '@/materials/basics/Section/Section';
import type { Colorset } from '@/materials/basics/Section/Section';
import Tag from '@/materials/basics/Tag/Tag';
import SectionHead from '@/materials/components/SectionHead/SectionHead';
import type { SectionHeadProps } from '@/materials/components/SectionHead/SectionHead';

// The next con DAC goes to, in a card under the photo.
export type PageHeaderNextCon = {
	// The day of the month: '21'.
	day: string;
	// The month, short: 'nov'.
	month: string;
	// The name, with the word in front: 'Volgende: Dutch Comic Con winter'.
	title: string;
	// When and where: 'Za 21 en zo 22 november · Jaarbeurs Utrecht'.
	sub: string;
	// Short facts as tags, from the desktop up: 'Fan Village, hal 7', 'DAC Meet za 15:00'. Defaults to none.
	tags?: string[];
	// The button: 'Ik ga ook', to the con in the agenda.
	action?: Action;
};

export type PageHeaderProps = {
	// The section's colour, one of the five colorsets. Defaults to White ('white').
	colorset?: Colorset;
	// The head of the page (see SectionHeadProps): the word from the menu ('Op de con'), one sentence with a full stop
	// ('Kom langs op de con.'), an intro on columns 9–12 from the desktop up, and maybe one button under it,
	// for a page that leads somewhere at once ('Naar de Discord-server' on Word lid).
	heading: SectionHeadProps;
	// The heading level of the block's title: 1 when the block opens the page, so its title is the page's only <h1>; 2
	// lower on a page. The page sets it from the block's place (PageBlocks). Defaults to 1.
	level?: 1 | 2;
	// The photo as wide as the grid, under the head. Defaults to none.
	media?: MediaProps;
	// The next con in a card under the photo (Op de con). Leave it out for none.
	nextCon?: PageHeaderNextCon;
};

// The next con in a card under the photo: the date, the name, when and where, the facts as tags and the button.
const PageHeaderNextConCard = ({
	day,
	month,
	title,
	sub,
	tags = [],
	action,
}: PageHeaderNextCon) => {
	return (
		<div className="page-header-next-con">
			<DateTile
				day={day}
				month={month}
				isMonthFirst
			/>
			<div className="page-header-next-con-text">
				<p className="title is-h4">{title}</p>
				<p className="body is-small page-header-next-con-sub">{sub}</p>
			</div>
			{tags.length > 0 && (
				<div className="page-header-next-con-tags">
					{tags.map((tag) => (
						<Tag
							key={tag}
							value={tag}
						/>
					))}
				</div>
			)}
			{action && (
				<Button
					value={action.value}
					url={action.url}
					target={action.target}
					variant={action.variant}
					icon={action.icon}
					className="page-header-next-con-action"
				/>
			)}
		</div>
	);
};

// The photo spans the page's content and gets wider per screen.
const IMAGE_SIZE: MediaSize = {
	default: 704,
	tablet: 1168,
	desktop: 1248,
};
const IMAGE_RATIO: Responsive<MediaRatio> = {
	default: '4by3',
	tablet: '9by4',
	desktop: '3by1',
};

const PageHeader = ({
	colorset = 'white',
	heading,
	level = 1,
	media,
	nextCon,
}: PageHeaderProps) => {
	// A head with the next con gets more space above and below than one with only a photo.
	const hasNextCon = Boolean(nextCon?.title);

	return (
		<Section
			element="header"
			colorset={colorset}
			size={hasNextCon ? 'm' : 's'}
			className="page-header"
		>
			<Container>
				<SectionHead
					{...heading}
					level={level}
					className="page-header-head"
				/>

				{/* As wide as the grid: 4:3 on a phone, a low strip from the tablet up (PageHeader.scss). */}
				{media?.src && (
					<Media
						{...media}
						isEager
						size={IMAGE_SIZE}
						ratio={IMAGE_RATIO}
						className="page-header-photo"
					/>
				)}
				{nextCon && hasNextCon && (
					<PageHeaderNextConCard {...nextCon} />
				)}
			</Container>
		</Section>
	);
};

export default PageHeader;
