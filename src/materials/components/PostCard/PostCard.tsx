// PostCard is one post in a list of news: the line with the kind and the date, the title and the first lines, with the
// photo as a print peeking out of the bottom, on soft gold lines. There is no button: the whole post is one link.

import type { CSSProperties } from 'react';

import { classNames } from '@/lib/classNames';
import Avatar from '@/materials/basics/Avatar/Avatar';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';
import type { MediaProps } from '@/materials/basics/Media/Media';
import PhotoPlaceholder from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';

// Who wrote the post.
export type PostCardAuthor = {
	// Their name, e.g. "Name Surname".
	name: string;
	// What they do at DAC, e.g. "Redacteur".
	role?: string;
	// Their Discord photo.
	avatarUrl?: string;
};

export type PostCardProps = {
	// The headline.
	title: string;
	// What kind of post it is, the first word of the line above the title: "Nieuws", "Bedankpost" or "Samenwerking".
	label: string;
	// When it was posted, written out, e.g. "12 november". Lists and cards show it; the post itself does not. Defaults to
	// none.
	date?: string;
	// The first lines of the post; the card shows two lines at most. Defaults to none.
	intro?: string;
	// The photo. Without one the grey frame shows (PhotoPlaceholder). Defaults to none.
	media?: MediaProps;
	// Who wrote it, shown under the first lines. On the news overview only the newest post gets it. Defaults to none.
	author?: PostCardAuthor;
	// Where the post leads. The whole post is the link. Defaults to none.
	url?: string;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

// The print leans a little, each post its own way, so a row of cards looks like loose photos. The angle
// follows from the title, so a post leans the same way wherever it shows up.
const PRINT_TILTS = ['-5deg', '4deg', '-3deg'];

// The gold lines behind the print, drawn around its middle: a ray every 8 degrees from the first ring
// outwards, four rings (the second and fourth dotted) and three small stars.
const RAY_ANGLES = Array.from({ length: 45 }, (_, index) => index * 8);
const STARS = [
	{
		x: -150,
		y: -70,
		scale: 1,
	},
	{
		x: -60,
		y: -150,
		scale: 0.75,
	},
	{
		x: 120,
		y: -120,
		scale: 0.625,
	},
];
const STAR_PATH = 'M0 -8C0.96 -0.96 0.96 -0.96 8 0C0.96 0.96 0.96 0.96 0 8C-0.96 0.96 -0.96 0.96 -8 0C-0.96 -0.96 -0.96 -0.96 0 -8Z';

// The gold lines behind the print. Decoration only, so screen readers skip it.
const PostCardLines = () => {
	return (
		<svg
			className="post-card-lines"
			viewBox="-210 -210 420 420"
			aria-hidden="true"
		>
			<g className="post-card-lines-rays">
				{RAY_ANGLES.map((angle) => (
					<line
						key={angle}
						x1={60}
						x2={260}
						transform={`rotate(${angle})`}
					/>
				))}
			</g>
			<g className="post-card-lines-rings">
				<circle r={76} />
				<circle
					r={104}
					className="is-dotted"
				/>
				<circle r={140} />
				<circle
					r={186}
					className="is-dotted"
				/>
			</g>
			<g className="post-card-lines-stars">
				{STARS.map((star) => (
					<path
						key={`${star.x}-${star.y}`}
						d={STAR_PATH}
						transform={`translate(${star.x} ${star.y}) scale(${star.scale})`}
					/>
				))}
			</g>
		</svg>
	);
};

// Hovering straightens the print, turns the lines behind it a little and underlines the title.
const PostCard = ({
	title,
	label,
	date,
	intro,
	media,
	author,
	url,
	className,
}: PostCardProps) => {
	const printStyle = {
		'--post-card-tilt': PRINT_TILTS[title.length % PRINT_TILTS.length],
	} as CSSProperties;

	return (
		<article className={classNames('post-card', className)}>
			<div className="post-card-words">
				<p className="post-card-line">
					<span className="post-card-label">{label}</span>
					{date && (
						<>
							<span
								className="post-card-dot"
								aria-hidden="true"
							/>
							<span className="post-card-date">{date}</span>
						</>
					)}
				</p>
				<h3 className="title is-h3 post-card-title">
					{url ? (
						<Interactive
							url={url}
							className="post-card-link"
						>
							{title}
						</Interactive>
					) : (
						title
					)}
				</h3>
				{intro && (
					<p className="body is-small post-card-intro">{intro}</p>
				)}
				{author && (
					<div className="post-card-author">
						<Avatar src={author.avatarUrl} />
						<div>
							<p className="post-card-author-name">{author.name}</p>
							{author.role && (
								<p className="body is-caption post-card-author-role">{author.role}</p>
							)}
						</div>
					</div>
				)}
			</div>
			<div
				className="post-card-print"
				style={printStyle}
			>
				<PostCardLines />
				{media?.src ? (
					<Media
						{...media}
						size={256}
						ratio="4by3"
						className="post-card-print-photo"
					/>
				) : (
					<PhotoPlaceholder
						size={256}
						ratio="4by3"
						className="post-card-print-photo"
					/>
				)}
			</div>
		</article>
	);
};

export default PostCard;
