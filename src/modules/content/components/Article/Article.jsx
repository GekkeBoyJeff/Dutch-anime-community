import { formatList } from '@/lib/formatList';
import Avatar from '@/materials/basics/Avatar/Avatar';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Container from '@/materials/basics/Container/Container';
import Content from '@/materials/basics/Content/Content';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Section from '@/materials/basics/Section/Section';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import IconFactList from '@/materials/components/IconFactList/IconFactList';
import Hero from '@/materials/contentBlocks/Hero/Hero';
import PageHeader from '@/materials/contentBlocks/PageHeader/PageHeader';
import PhotoMosaic from '@/materials/contentBlocks/PhotoMosaic/PhotoMosaic';
import type { ArticlePost, PostCardProps } from '@/modules/content/data/sitePosts';

import MoreNews from './MoreNews';
import ShareLinks from './ShareLinks';

export type ArticleProps = {
	// The post.
	post: ArticlePost;
	// The other newest posts, for "Meer nieuws" beside the text.
	morePosts: PostCardProps[];
};

/**
 * Article is one news post as a page: the photo filling the head with the title and the short description on it (on
 * white without a photo), then under it the kind of post with Delen and the facts with an icon, as on an event's page,
 * the text on columns 1–8 and "Meer nieuws" on 10–12, staying in view while you scroll (under the post on a tablet and
 * a phone). A thank-you post adds its figures, photos and who helped. It ends with who wrote it.
 */
const Article = ({
	post,
	morePosts,
}: ArticleProps) => {
	const { thanks } = post;
	const figures = (thanks?.figures ?? []).filter((figure) => figure.value !== '0');
	const photos = thanks?.photos ?? [];
	const staff = thanks?.staff ?? [];

	return (
		<article className="article">
			{post.media?.src ? (
				<Hero
					title={post.title}
					intro={post.intro}
					media={post.media}
				/>
			) : (
				<PageHeader
					heading={{
						title: post.title,
						intro: post.intro,
					}}
				/>
			)}

			<Section
				size="s"
				className="article-body"
			>
				<Container>
					<Columns>
						<Column
							span={{ desktop: 8 }}
							className="article-main"
						>
							<div className="article-meta">
								<div className="article-meta-top">
									<div className="article-tags">
										<Tag value={post.kind === 'thankYou' ? 'Bedankpost' : 'Nieuws'} />
										{post.paidBy && (
											<p className="body is-caption article-paid">
												{'In samenwerking met '}
												{post.paidBy.url ? (
													<Interactive
														url={post.paidBy.url}
														value={post.paidBy.name}
														target="_blank"
														isSponsored
													/>
												) : post.paidBy.name}
											</p>
										)}
									</div>
									<ShareLinks title={post.title} />
								</div>
								<IconFactList items={post.facts} />
							</div>

							{post.text && (
								<Content
									value={post.text}
									size="standard"
								/>
							)}

							{figures.length > 0 && (
								<div className="article-part">
									<Title
										value="De cijfers"
										size={3}
										element="h2"
									/>
									<Columns>
										{figures.map((figure) => (
											<Column
												key={figure.label}
												span={{ tablet: 4 }}
											>
												<p className="article-figure">
													<Title
														value={figure.value}
														size={1}
														element="span"
													/>
													<span className="body is-small article-figure-label">{figure.label}</span>
												</p>
											</Column>
										))}
									</Columns>
								</div>
							)}

							{photos.length > 0 && (
								<PhotoMosaic
									colorset="light"
									heading={{
										label: 'Foto’s',
										title: 'Zo zag het eruit.',
										size: 3,
									}}
									items={photos}
								/>
							)}

							{staff.length > 0 && (
								<div className="article-thanks">
									<p className="body is-large article-thanks-names">
										{'Met dank aan '}
										<strong>{formatList(staff)}</strong>
										.
									</p>
									<p className="body is-small article-thanks-note">Wie niet op de site wil, staat er niet bij.</p>
								</div>
							)}

							<footer className="article-author">
								<Avatar size={48} />
								<p className="article-author-text">
									<Title
										text={`Geschreven door ${post.author.name}`}
										size={4}
										element="span"
									/>
									<span className="body is-small article-author-role">{post.author.role}</span>
								</p>
							</footer>
						</Column>

						{morePosts.length > 0 && (
							<Column
								span={{ desktop: 3 }}
								offset={{
									desktop: 9,
								}}
								className="article-side"
							>
								<MoreNews items={morePosts} />
							</Column>
						)}
					</Columns>
				</Container>
			</Section>
		</article>
	);
};

export default Article;
