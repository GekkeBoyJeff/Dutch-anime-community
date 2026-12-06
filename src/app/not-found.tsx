import type { Metadata } from 'next';

import PageNotFound from './PageNotFound';

import './PageNotFound.scss';

// The 404 page. Next.js shows it for every address the site does not have, and for a page that calls notFound() (an
// event or a post that is not there). The static export writes it to out/404.html, which the web host serves for any
// unknown address (public/.htaccess). It reads nothing from the database: Next.js renders this file along with every
// route of the app, the dashboard's too, where a database read would run and fail the build. So it has the site's frame
// with a fixed logo and footer line instead of the menu bar and footer that are edited in the dashboard.

// Next.js adds "noindex" to this page itself, so search engines leave it out.
export const metadata: Metadata = {
	title: 'Deze pagina bestaat niet',
};

const NotFound = () => {
	return <PageNotFound />;
};

export default NotFound;
