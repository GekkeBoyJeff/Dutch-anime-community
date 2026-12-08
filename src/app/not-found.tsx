import type { Metadata } from 'next';

import Actions from '@/materials/basics/Actions/Actions';
import Container from '@/materials/basics/Container/Container';
import Media from '@/materials/basics/Media/Media';
import Section from '@/materials/basics/Section/Section';
import Title from '@/materials/basics/Title/Title';
import SiteFrame from '@/materials/structures/SiteFrame/SiteFrame';

import './not-found.scss';

// The 404 page: what the site shows at an address that does not exist, in the site's frame: the logo on top (a link to
// Home), and in the white panel Amelia peeking over its edge, one sentence and the way back to Home and the agenda.
// Next.js shows it for every address the site does not have, and for a page that calls notFound() (an event or a post
// that is not there). The static export writes it to out/404.html, which the web host serves for any unknown address
// (public/.htaccess). It reads nothing from the database: Next.js renders this file along with every route of the app,
// the dashboard's too, where a database read would run and fail the build. So it has the site's frame with a fixed logo
// and no footer instead of the menu bar and footer that are edited in the dashboard.

// Next.js adds "noindex" to this page itself, so search engines leave it out.
export const metadata: Metadata = {
	title: 'Deze pagina bestaat niet',
};

// The logo and name in the fixed bar of the 404 page.
const BRAND = {
	title: 'Dutch Anime Community',
	src: '/media/dac-logo.svg',
};

const NotFound = () => {
	return (
		<SiteFrame navigation={{ brand: BRAND }}>
			<Section
				colorset="white"
				className="page-not-found"
			>
				<Container>
					<div className="page-not-found-content">
						<Media
							variant="plain"
							src="/media/amelia-gluurt.webp"
							alt=""
							size={256}
							ratio="1by1"
							mode="fit"
						/>
						<Title value="Deze pagina bestaat niet." size={1} />
						<p className="body is-large page-not-found-text">Misschien is de link oud, of zit er een typfout in het adres.</p>
						<Actions
							actions={[
								{
									value: 'Naar Home',
									url: '/',
									icon: 'arrow-up-right',
								},
								{
									value: 'Naar de agenda',
									url: '/agenda',
									variant: 'outline',
								},
							]}
						/>
					</div>
				</Container>
			</Section>
		</SiteFrame>
	);
};

export default NotFound;
