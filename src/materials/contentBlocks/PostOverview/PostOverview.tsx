'use client';

// PostOverview is the "Overzicht van posts" block, the whole Nieuws page: the head, a row of filters with how many
// posts each has ("Nieuws · 8"), and every post as a card, a page at a time behind "Meer laden".

import { useState } from 'react';

import { breakpoints } from '@/design-system/breakpoints.mjs';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Container from '@/materials/basics/Container/Container';
import Link from '@/materials/basics/Link/Link';
import Pill from '@/materials/basics/Pill/Pill';
import Section from '@/materials/basics/Section/Section';
import type { Colorset } from '@/materials/basics/Section/Section';
import PostCard from '@/materials/components/PostCard/PostCard';
import type { PostCardProps } from '@/materials/components/PostCard/PostCard';
import SectionHead from '@/materials/components/SectionHead/SectionHead';
import type { SectionHeadProps } from '@/materials/components/SectionHead/SectionHead';

// The kinds of post, which the filters keep. A news post with a paid partner is still news, but lists call it
// "Samenwerking"; the word "betaald" never shows on the site.
export type PostKind = 'news' | 'thankYou' | 'partnership';

// One post on the overview: its news card, and its kind for the filters.
export type PostOverviewItem = PostCardProps & {
	// The kind of post (see PostKind).
	kind: PostKind;
};

// One filter above the posts: its name and the kind of post it keeps. Alles keeps every kind.
export type PostOverviewFilter = {
	// The name on the pill: 'Nieuws'.
	value: string;
	// The kind of post it keeps. Defaults to none: every kind (Alles).
	kind?: PostKind;
};

export type PostOverviewProps = {
	// The section's colour, one of the five colorsets. Defaults to White ('white').
	colorset?: Colorset;
	// The head of the page: the word from the menu, the title, the intro and a link.
	heading: SectionHeadProps;
	// The heading level of the block's title: 1 when the block opens the page, so its title is the page's only <h1>; 2
	// lower on a page. The page sets it from the block's place (PageBlocks). Defaults to 1.
	level?: 1 | 2;
	// The filters, in order. The first one is chosen when the page opens.
	filters: PostOverviewFilter[];
	// Every post, newest first; loadAllPosts fills them. Only the newest shows who wrote it. Defaults to none.
	items?: PostOverviewItem[];
	// The text on the button that shows the next posts: 'Meer laden'.
	moreLabel: string;
};

// How many posts show at first, and how many more each press of "Meer laden" adds: three rows of three on a desktop,
// four rows of two on a tablet, five under each other on a phone.
const PAGE_SIZES = {
	phone: 5,
	tablet: 8,
	desktop: 9,
};

// Narrower than a tablet, and narrower than a desktop. "not all and (min-width: …)" matches exactly where
// "(min-width: …)" does not. Both are false in the static export, so the built page uses the desktop size.
const PHONE_QUERY = `not all and (min-width: ${breakpoints.tablet})`;
const BELOW_DESKTOP_QUERY = `not all and (min-width: ${breakpoints.desktop})`;

const PostOverview = ({
	colorset = 'white',
	heading,
	level = 1,
	filters,
	items = [],
	moreLabel,
}: PostOverviewProps) => {
	const [activeKind, setActiveKind] = useState<PostKind | undefined>(filters[0]?.kind);
	const [pageCount, setPageCount] = useState(1);
	const isPhone = useMediaQuery(PHONE_QUERY);
	const isBelowDesktop = useMediaQuery(BELOW_DESKTOP_QUERY);
	let pageSize = PAGE_SIZES.desktop;

	if (isPhone) {
		pageSize = PAGE_SIZES.phone;
	} else if (isBelowDesktop) {
		pageSize = PAGE_SIZES.tablet;
	}

	const [newest] = items;
	const filteredPosts = items.filter((post) => !activeKind || post.kind === activeKind);
	const visiblePosts = filteredPosts.slice(0, pageCount * pageSize);

	const countPosts = (kind: PostKind | undefined) => items.filter((post) => !kind || post.kind === kind).length;

	// A new filter starts again at the first page of its posts.
	const handleFilter = (kind: PostKind | undefined) => () => {
		setActiveKind(kind);
		setPageCount(1);
	};

	const handleShowMore = () => {
		setPageCount(pageCount + 1);
	};

	return (
		<Section
			colorset={colorset}
			size="s"
		>
			<Container>
				<div className="post-overview">
					<SectionHead
						{...heading}
						link={undefined}
						level={level}
					/>

					{/* The link to Discord: under the intro on a phone, at the end of the filters from the tablet up, where the
					row of filters no longer scrolls (PostOverview.scss shows one of the two). A link to another site opens
					in a new tab, with the arrow that says so. */}
					{heading.link && (
						<Link
							value={heading.link.value}
							url={heading.link.url}
							target={heading.link.url.startsWith('http') ? '_blank' : undefined}
							icon={heading.link.url.startsWith('http') ? 'arrow-up-right' : 'arrow-right'}
							className="post-overview-link is-phone"
						/>
					)}

					<div className="post-overview-list">
						<div className="post-overview-filters">
							{filters.map((filter) => (
								<Pill
									key={filter.value}
									value={filter.value}
									count={countPosts(filter.kind)}
									isActive={filter.kind === activeKind}
									onClick={handleFilter(filter.kind)}
								/>
							))}
							{heading.link && (
								<Link
									value={heading.link.value}
									url={heading.link.url}
									target={heading.link.url.startsWith('http') ? '_blank' : undefined}
									icon={heading.link.url.startsWith('http') ? 'arrow-up-right' : 'arrow-right'}
									className="post-overview-link is-wide"
								/>
							)}
						</div>

						<Columns>
							{visiblePosts.map((post) => (
								<Column
									key={post.url}
									span={{
										default: 12,
										tablet: 6,
										desktop: 4,
									}}
								>
									<PostCard
										{...post}
										author={post === newest ? post.author : undefined}
									/>
								</Column>
							))}
						</Columns>

						{filteredPosts.length === 0 && (
							<p className="body post-overview-empty">Nog geen nieuws.</p>
						)}

						{visiblePosts.length < filteredPosts.length && (
							<Button
								variant="outline"
								value={moreLabel}
								onClick={handleShowMore}
								className="post-overview-more"
							/>
						)}
					</div>
				</div>
			</Container>
		</Section>
	);
};

export default PostOverview;
