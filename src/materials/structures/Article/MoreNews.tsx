// MoreNews is "Meer nieuws" beside the text of a post: the other newest posts as rows, each a small photo beside its
// kind, date and title, and a link to all news. The whole row is the link: hovering darkens its photo and underlines
// the title.

import Interactive from '@/materials/basics/Interactive/Interactive';
import Link from '@/materials/basics/Link/Link';
import Media from '@/materials/basics/Media/Media';
import type { MediaSize } from '@/materials/basics/Media/Media';
import PhotoPlaceholder from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';
import type { PostCardProps } from '@/materials/components/PostCard/PostCard';

type MoreNewsProps = {
	// The other newest posts, as the news cards have them; each shows as a row.
	items: PostCardProps[];
};

// The photo fills a small 4 by 3 square beside the title (MoreNews.scss).
const IMAGE_SIZE: MediaSize = {
	default: 128,
	desktop: 104,
};

const MoreNews = ({ items }: MoreNewsProps) => {
	return (
		<aside className="more-news">
			<p className="more-news-label">Meer nieuws</p>

			<ul className="more-news-posts">
				{items.map((post) => (
					<li key={post.title}>
						<article className="more-news-post">
							<div className="more-news-photo">
								{post.media?.src ? (
									<Media
										{...post.media}
										size={IMAGE_SIZE}
										ratio="4by3"
										className="more-news-media"
									/>
								) : (
									<PhotoPlaceholder
										size={IMAGE_SIZE}
										ratio="4by3"
										className="more-news-media"
									/>
								)}
							</div>
							<div className="more-news-text">
								<p className="more-news-line">
									<span className="more-news-kind">{post.label}</span>
									{post.date && (
										<>
											<span
												className="more-news-dot"
												aria-hidden="true"
											/>
											<span className="more-news-date">{post.date}</span>
										</>
									)}
								</p>
								<h3 className="more-news-title">
									{post.url ? (
										<Interactive
											url={post.url}
											className="more-news-link"
										>
											{post.title}
										</Interactive>
									) : (
										post.title
									)}
								</h3>
							</div>
						</article>
					</li>
				))}
			</ul>

			<Link
				icon="arrow-right"
				value="Al het nieuws"
				url="/nieuws"
				className="more-news-all"
			/>
		</aside>
	);
};

export default MoreNews;
