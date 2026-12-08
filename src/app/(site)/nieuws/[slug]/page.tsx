import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { loadSitePosts } from '@/materials/contentBlocks/loadSitePosts';
import Article from '@/materials/structures/Article/Article';
import SiteFrame from '@/materials/structures/SiteFrame/SiteFrame';

import { getBuildSupabase } from '../../_data/getBuildSupabase';
import { loadPageFrame } from '../../_data/loadPage';

// One post, at /nieuws/<slug>: news from DAC, news with a partner, a paid partnership or a thank-you post, all as the
// same article. The site is a static export, so the build makes one page per published post (loadSitePosts.ts); a
// newly published post starts a new build. A post ends with who wrote it; the footer follows, without a closing block.

type PostPageProps = {
	// The [slug] part of the address. Next.js hands a page its address parts as a promise.
	params: Promise<{ slug: string }>;
};

// How many other posts "Meer nieuws" shows beside the text.
const MORE_NEWS_COUNT = 4;

// A static export stops with an error when a [slug] page has no page to build at all. Without a published post the
// build makes this one address, which is a 404 like every address that is not a post: a slug never has an underscore.
const NO_POSTS_SLUG = '_';

// Only the published posts exist; any other address is a 404.
export const dynamicParams = false;

// generateStaticParams tells Next.js which addresses of this [slug] page to build: one per published post.
export const generateStaticParams = async () => {
	const posts = await loadSitePosts(getBuildSupabase());

	if (posts.length === 0) {
		return [{ slug: NO_POSTS_SLUG }];
	}

	return posts.map((post) => ({
		slug: post.slug,
	}));
};

// The <title> and the description for Google: the post's title and intro.
export const generateMetadata = async ({ params }: PostPageProps): Promise<Metadata> => {
	const { slug } = await params;
	const post = (await loadSitePosts(getBuildSupabase())).find((published) => published.slug === slug);

	return {
		title: post?.article.title,
		description: post?.article.intro,
	};
};

const PostPage = async ({ params }: PostPageProps) => {
	const { slug } = await params;
	const [posts, frame] = await Promise.all([
		loadSitePosts(getBuildSupabase()),
		// No page of the editor is at this address, so it gets the menu bar and footer of the page above it: Nieuws.
		loadPageFrame(`/nieuws/${slug}`),
	]);
	const post = posts.find((published) => published.slug === slug);

	if (!post) {
		notFound();
	}

	// The newest other posts, as rows: the photo, the kind and date, and the title.
	const otherPosts = posts.filter((published) => published.slug !== slug).slice(0, MORE_NEWS_COUNT);

	return (
		<SiteFrame
			navigation={frame.navigation}
			footer={frame.footer}
		>
			<Article
				post={post.article}
				morePosts={otherPosts.map((published) => published.card)}
			/>
		</SiteFrame>
	);
};

export default PostPage;
