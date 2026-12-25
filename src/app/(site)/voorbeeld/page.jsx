import type { Metadata } from 'next';
import { Suspense } from 'react';

import Preview from '@/modules/content/components/Preview/Preview';

import '@/modules/content/components/Preview/PreviewDragLabel/PreviewDragLabel.scss';
import '@/modules/content/components/Preview/Preview.scss';

// /voorbeeld/?pagina=<id> or ?post=<id>: a page or a post of the site as it will be, before it is live. The page editor
// in the dashboard shows it in a frame beside the fields, and the post editor opens it with "Voorbeeld". It draws the
// site's frame itself, with the page's own menu bar and footer or Home's, so it looks exactly like the site.

// The <title>, and no place in search engines.
export const metadata: Metadata = {
	title: 'Voorbeeld',
	// A preview of a draft is never meant for search engines.
	robots: {
		index: false,
		follow: false,
	},
};

// Preview reads ?pagina= or ?post= in the browser (the site is a static export, so the build cannot know them). Next.js
// asks for a component that reads the address to wait inside Suspense, so the rest of the page can be built without it.
const PreviewPage = () => {
	return (
		<Suspense>
			<Preview />
		</Suspense>
	);
};

export default PreviewPage;
