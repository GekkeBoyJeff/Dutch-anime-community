// Article is one news post as a page: the photo, the title and the text, with what the post is about and more news
// beside it. On a desktop the text takes columns 1–8 and the side (the event or the partner, then "Meer nieuws")
// columns 10–12, staying in view while you scroll; a tablet and a phone put the side under the text. A post shows only
// the parts it has.

import type { Responsive } from '@/lib/responsive';
import Avatar from '@/materials/basics/Avatar/Avatar';
import Breadcrumb from '@/materials/basics/Breadcrumb/Breadcrumb';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Container from '@/materials/basics/Container/Container';
import Content from '@/materials/basics/Content/Content';
import Media from '@/materials/basics/Media/Media';
import type { MediaProps, MediaRatio, MediaSize } from '@/materials/basics/Media/Media';
import Section from '@/materials/basics/Section/Section';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import PhotoPlaceholder from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';
import type { PostCardProps } from '@/materials/components/PostCard/PostCard';
import UserChip from '@/materials/components/UserChip/UserChip';
import type { PostKind } from '@/materials/contentBlocks/PostOverview/PostOverview';

import MoreNews from './MoreNews';
import PostAside from './PostAside';
import type { PostAsideProps } from './PostAside';
import ShareButton from './ShareButton';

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
	// The figures of the con: a number and what it counts.
	figures?: ArticleFigure[];
	// Three photos from Media.
	photos?: MediaProps[];
	// The first names of the staff who want to be on the site.
	staff?: string[];
};

// A post as the article shows it: the fields of the post editor, with the date and the author from publishing.
export type ArticlePost = {
	// The last part of the address: /nieuws/<slug>.
	slug: string;
	// News, a thank-you post, or a paid partnership (shown as "Samenwerking" in lists).
	kind: PostKind;
	// When it was published, written out. Lists and cards show it; the post itself does not.
	date: string;
	// The title, as the page's <h1>.
	title: string;
	// The short description under the title, and the line on its card.
	intro: string;
	// The photo at the top. Defaults to none: the grey frame shows (PhotoPlaceholder).
	media?: MediaProps;
	// Who wrote it, at the bottom beside "Delen".
	author: ArticleAuthor;
	// A paid partnership: the partner's name, shown once above the title as "In samenwerking met …". Defaults to none.
	paidBy?: string;
	// The text, with its headings, as simple HTML. Defaults to none: the post shows only its title and description.
	text?: string;
	// What the post is about, on columns 10–12: its event or its partner. Defaults to none.
	aside?: PostAsideProps;
	// A thank-you post's figures, photos and staff. Defaults to none.
	thanks?: ArticleThanks;
};

export type ArticleProps = {
	// The post.
	post: ArticlePost;
	// The other newest posts, for "Meer nieuws" beside the text.
	morePosts: PostCardProps[];
};

// The post's photo spans the page's content, lower on a computer; a thank-you photo is smaller, tall on a phone.
const IMAGE_SIZE: MediaSize = {
	default: 704,
	tablet: 1168,
	desktop: 1248,
};
const IMAGE_RATIO: Responsive<MediaRatio> = {
	default: '16by10',
	desktop: '16by7',
};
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
	const figures = thanks?.figures ?? [];
	const photos = thanks?.photos ?? [];
	const staff = thanks?.staff ?? [];

	return (
		<Section
			element="article"
			size="s"
			className="article"
		>
			<Container>
				<Breadcrumb
					items={[
						{
							value: 'Nieuws',
							url: '/nieuws',
						},
					]}
				/>

				{post.media?.src ? (
					<Media
						{...post.media}
						isEager
						size={IMAGE_SIZE}
						ratio={IMAGE_RATIO}
						className="article-photo"
					/>
				) : (
					<PhotoPlaceholder
						size={IMAGE_SIZE}
						ratio={IMAGE_RATIO}
						className="article-photo"
					/>
				)}

				<Columns>
					<Column
						span={{
							default: 12,
							desktop: 8,
						}}
						className="article-main"
					>
						<header className="article-head">
							{/* A paid partnership says once, above the title, who it is with; the word "betaald" is never shown. */}
							{post.paidBy && (
								<Tag
									value={`In samenwerking met ${post.paidBy}`}
									isPill
									className="article-paid"
								/>
							)}
							{!post.paidBy && (
								<Tag
									value={post.kind === 'thankYou' ? 'Bedankpost' : 'Nieuws'}
									tone="purple"
									isPill
								/>
							)}
							<Title
								element="h1"
								size={1}
								value={post.title}
							/>
							<Content
								value={post.intro}
								size="large"
								className="article-intro"
							/>
						</header>

						{post.text && (
							<Content
								value={post.text}
								size="standard"
								className="article-body"
							/>
						)}

						{figures.length > 0 && (
							<Columns className="article-figures">
								{figures.map((figure) => (
									<Column
										key={figure.label}
										span={{
											default: 12,
											tablet: 4,
										}}
									>
										<p className="article-figure">
											<span className="title is-h2">{figure.value}</span>
											<span className="body is-small article-figure-label">{figure.label}</span>
										</p>
									</Column>
								))}
							</Columns>
						)}

						{photos.length > 0 && (
							<Columns className="article-photos">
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
											className="article-thanks-photo"
										/>
									</Column>
								))}
							</Columns>
						)}

						{staff.length > 0 && (
							<div className="article-thanks">
								<Title
									size={4}
									element="h2"
									value="Met dank aan"
								/>
								<ul className="article-thanks-list">
									{staff.map((name, index) => (
										// Two people of the staff can share a first name, so the place in the list is the key.
										<li key={index}>
											<UserChip
												name={name}
												layout="name"
											/>
										</li>
									))}
								</ul>
								<p className="body is-caption article-thanks-note">Wie niet op de site wil, staat er niet bij.</p>
							</div>
						)}

						<footer className="article-author">
							<Avatar
								size={48}
							/>
							<p className="article-author-text">
								<span className="title is-h4">Geschreven door {post.author.name}</span>
								<span className="body is-small article-author-role">{post.author.role}</span>
							</p>
							<ShareButton title={post.title} />
						</footer>
					</Column>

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
						{post.aside && (
							<PostAside {...post.aside} />
						)}
						{morePosts.length > 0 && (
							<MoreNews items={morePosts} />
						)}
					</Column>
				</Columns>
			</Container>
		</Section>
	);
};

export default Article;
