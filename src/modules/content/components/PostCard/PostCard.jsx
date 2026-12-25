import type { CSSProperties } from 'react';

import Avatar from '@/materials/basics/Avatar/Avatar';
import GoldLines from '@/materials/basics/GoldLines/GoldLines';
import Interactive from '@/materials/basics/Interactive/Interactive';
import PhotoPlaceholder from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';
import type { PostCardProps } from '@/modules/content/data/sitePosts';

// The print leans a little, each post its own way, so a row of cards looks like loose photos. The angle
// follows from the title, so a post leans the same way wherever it shows up.
const PRINT_TILTS = ['-5deg', '4deg', '-3deg'];

// The width the photo is drawn in its print, measured on the site.
const IMAGE_SIZE = 240;

/**
 * PostCard is one post in a list of news: the line with the kind and the date, the title and the first lines, with the
 * photo as a print peeking out of the bottom, on soft gold lines. There is no button: the whole post is one link.
 *
 * Hovering straightens the print, turns the lines behind it a little and underlines the title.
 */
const PostCard = ({
	title,
	label,
	date,
	intro,
	media,
	author,
	url,
}: PostCardProps) => {
	const printStyle = {
		'--post-card-tilt': PRINT_TILTS[title.length % PRINT_TILTS.length],
	} as CSSProperties;

	return (
		<article className="post-card">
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
							value={title}
						/>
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
				<GoldLines variant="print" />
				<PhotoPlaceholder
					media={media}
					size={IMAGE_SIZE}
					ratio="4by3"
				/>
			</div>
		</article>
	);
};

export default PostCard;
