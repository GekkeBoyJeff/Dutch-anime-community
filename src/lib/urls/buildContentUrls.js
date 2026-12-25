// What: the addresses of "Inhoud": the list of pages, one page in the page editor, the posts, one post, Media, the
// preview pages of the site that show a page, a post or one block before they are live, a post's address on the site,
// and the share card a shared link to a page, event or post shows.
// Why: the dashboard's menu, the lists, the editors, a con's "Na afloop", the preview and the site's posts link to the
// same places, so each address is built once. The database writes a page's editor into its notifications as well
// (private.page_editor_url()), in the same shape.
// Use: buildPageEditorUrl(page.id), buildPostUrl(post.id), buildPagePreviewUrl(page.id), buildPostSitePath(post.slug),
// buildShareCardImage('/agenda/')

// "Inhoud › Pagina's": every page of the site.
export const SITE_PAGES_URL = '/dashboard/inhoud/';

// "Inhoud › Posts": every post.
export const POSTS_URL = '/dashboard/inhoud/posts/';

// "Inhoud › Media": the photos of the site.
export const MEDIA_URL = '/dashboard/inhoud/media/';

// The page editor on one page. It is one static page that reads ?id=, because the site is a static export and the
// pages are made after it is built.
export const buildPageEditorUrl = (id: number): string => `${SITE_PAGES_URL}pagina/?id=${id}`;

// The editor of one post, a static page that reads ?id= as well.
export const POST_URL = '/dashboard/inhoud/posts/post/';
export const buildPostUrl = (id: number): string => `${POST_URL}?id=${id}`;

// The preview page of the site with a page's open version, as the page editor shows it in the middle.
export const buildPagePreviewUrl = (id: number): string => `/voorbeeld/?pagina=${id}`;

// The preview page of the site with a post as it is saved, before it is published.
export const buildPostPreviewUrl = (id: number): string => `/voorbeeld/?post=${id}`;

// The preview page of the site with no page around it, for one block that "Blok toevoegen" shows.
export const BLOCK_PREVIEW_URL = '/voorbeeld/?blok';

// The address of a published post on the site, from the last part of it.
export const buildPostSitePath = (slug: string): string => `/nieuws/${slug}/`;

// The address of a page on the site: an editor gives a page its path without the slash the site's addresses end in;
// Home is the site itself.
export const buildPageSitePath = (path: string): string => (path === '/' ? '/' : `${path}/`);

// The size of a share card, the one Open Graph asks for.
export const SHARE_CARD_SIZE = {
	width: 1200,
	height: 630,
};

// A share card as a link preview reads it: where it is, how large, and what kind of file. A JPEG, because WhatsApp shows
// a link's image large only when the file is small.
type ShareCardImage = {
	url: string;
	width: number;
	height: number;
	type: 'image/jpeg';
};

// The file name of the share card of an address on the site, the image a shared link to it shows: the own photo of the
// page, event or post, or a poster (ShareCard) without one. home.jpg for Home, over-dac--team.jpg for /over-dac/team/.
export const buildShareCardName = (path: string): string => {
	const name = path.split('/').filter(Boolean).join('--') || 'home';

	return `${name}.jpg`;
};

// The share card of an address, for its page's metadata: /share-cards/home.jpg for Home, with its size and kind of file,
// so an app that shows the link knows at once that it is a large picture.
export const buildShareCardImage = (path: string): ShareCardImage => ({
	url: `/share-cards/${buildShareCardName(path)}`,
	...SHARE_CARD_SIZE,
	type: 'image/jpeg',
});
