// Article is one news post as a page: the photo filling the head with the title and the short description on it (on
// white without a photo), then under it the kind of post with Delen and the facts with an icon, as on an event's page,
// the text on columns 1–8 and "Meer nieuws" on 10–12, staying in view while you scroll (under the post on a tablet and
// a phone). A thank-you post adds its figures, photos and who helped. It ends with who wrote it.

import { formatList } from '@/lib/formatList';
import type { Responsive } from '@/lib/responsive';
import Avatar from '@/materials/basics/Avatar/Avatar';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Container from '@/materials/basics/Container/Container';
import Content from '@/materials/basics/Content/Content';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';
import type { MediaProps, MediaRatio, MediaSize } from '@/materials/basics/Media/Media';
import Section from '@/materials/basics/Section/Section';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import IconFactList from '@/materials/components/IconFactList/IconFactList';
import type { IconFact } from '@/materials/components/IconFactList/IconFactList';
import Hero from '@/materials/contentBlocks/Hero/Hero';
import PageHeader from '@/materials/contentBlocks/PageHeader/PageHeader';
import type { PostKind } from '@/materials/contentBlocks/PostOverview/PostOverview';
import type { PostCardProps } from '@/modules/content/components/PostCard/PostCard';

import MoreNews from './MoreNews';
import ShareLinks from './ShareLinks';

// Who wrote a post: the editor who published it.
export type ArticleAuthor = {
	// Their name, in "Geschreven door …".
	name: string;
	// What they do at DAC: 'Redacteur'.
	role: string;
};

// One figure of a thank-you post: '412' and 'kaarten gescand'.
export type ArticleFigure = {
	// The number, large: '412'.
	value: string;
	// What it counts, under the number: 'kaarten gescand'.
	label: string;
};

// The parts of a thank-you post (bedankpost) that come from its event. The editor can leave each one out.
export type ArticleThanks = {
	// The figures of the con: a number and what it counts. A figure of 0 is left out.
	figures?: ArticleFigure[];
	// Three photos from Media.
	photos?: MediaProps[];
	// The first names of the staff who want to be on the site.
	staff?: string[];
};

// The partner of a paid partnership, once, in the yellow tag beside the kind: "In samenwerking met …".
export type ArticlePaidBy = {
	// Their name.
	name: string;
	// Their site, behind the name. Defaults to none.
	url?: string;
};

// A post as the article shows it: the fields of the post editor, with the dates and the author from publishing.
export type ArticlePost = {
	// The last part of the address: /nieuws/<slug>.
	slug: string;
	// News, a thank-you post, or a paid partnership (shown as "Samenwerking" in lists).
	kind: PostKind;
	// When it was published, written out, for lists and cards; the post itself says it in its facts.
	date: string;
	// The title, as the page's <h1>.
	title: string;
	// The short description under the title, and the line on its card.
	intro: string;
	// The photo that fills the head. Defaults to none: the head is in words on white.
	media?: MediaProps;
	// Who wrote it, at the bottom.
	author: ArticleAuthor;
	// A paid partnership's partner. Defaults to none.
	paidBy?: ArticlePaidBy;
	// The facts under the photo: when it was placed (and changed), the event it is about, the partner it is with.
	facts: IconFact[];
	// The text, with its headings, as simple HTML. Defaults to none: the post shows only its title and description.
	text?: string;
	// A thank-you post's figures, photos and staff. Defaults to none.
	thanks?: ArticleThanks;
};

export type ArticleProps = {
	// The post.
	post: ArticlePost;
	// The other newest posts, for "Meer nieuws" beside the text.
	morePosts: PostCardProps[];
};

// The photos of a thank-you post: three in a row, tall on a phone.
const THANKS_SIZE: MediaSize = {
	default: 240,
	tablet: 400,
	desktop: 264,
};
const THANKS_RATIO: Responsive<MediaRatio> = {
	default: '4by5',
	tablet: '16by10',
};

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
							span={{
								default: 12,
								desktop: 8,
							}}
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
												span={{
													default: 12,
													tablet: 4,
												}}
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
								<div className="article-part">
									<Title
										value="Foto’s"
										size={3}
										element="h2"
									/>
									<Columns>
										{photos.map((photo, index) => (
											<Column
												// The photos have no id of their own and never change order.
												key={index}
												span={4}
											>
												<Media
													{...photo}
													size={THANKS_SIZE}
													ratio={THANKS_RATIO}
												/>
											</Column>
										))}
									</Columns>
								</div>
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
								span={{
									default: 12,
									desktop: 3,
								}}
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
