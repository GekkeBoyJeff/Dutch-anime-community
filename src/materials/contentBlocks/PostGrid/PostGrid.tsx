// PostGrid is the "Posts naast elkaar" block: the newest posts as cards in a row, as on Home and Community (news from
// DAC, from the cons and groups it works with, and thank-you posts).

import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Container from '@/materials/basics/Container/Container';
import Section from '@/materials/basics/Section/Section';
import type { Colorset } from '@/materials/basics/Section/Section';
import PostCard from '@/materials/components/PostCard/PostCard';
import type { PostCardProps } from '@/materials/components/PostCard/PostCard';
import SectionHead from '@/materials/components/SectionHead/SectionHead';
import type { SectionHeadProps } from '@/materials/components/SectionHead/SectionHead';

export type PostGridProps = {
	// The section head: the label, the title, the intro and the link to all news.
	heading?: SectionHeadProps;
	// The heading level of the block's title: 1 when the block opens the page, so its title is the page's only <h1>; 2
	// lower on a page. The page sets it from the block's place (PageBlocks). Defaults to 2.
	level?: 1 | 2;
	// The newest posts, newest first; the first three are shown. loadPostGrid fills them. Defaults to none.
	items?: PostCardProps[];
	// The section's colour: Paper ('light') where the section above is white. Defaults to White ('white').
	colorset?: Colorset;
};

// How many posts the block shows on a desktop. A tablet and a phone show the first two, so a row never ends with one
// card on its own.
const SHOWN_POSTS = 3;

const PostGrid = ({
	heading,
	level = 2,
	items = [],
	colorset = 'white',
}: PostGridProps) => {
	return (
		<Section
			colorset={colorset}
			className="post-grid"
		>
			<Container>
				{heading && (
					<SectionHead
						{...heading}
						level={level}
						className="post-grid-head"
					/>
				)}

				<Columns className="post-grid-posts">
					{items.slice(0, SHOWN_POSTS).map((post) => (
						<Column
							key={post.title}
							span={{
								default: 12,
								tablet: 6,
								desktop: 4,
							}}
							className="post-grid-post"
						>
							<PostCard {...post} />
						</Column>
					))}
				</Columns>

				{items.length === 0 && (
					<p className="body post-grid-empty">Nog geen nieuws.</p>
				)}
			</Container>
		</Section>
	);
};

export default PostGrid;
