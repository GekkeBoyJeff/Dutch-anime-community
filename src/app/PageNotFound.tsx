import Actions from '@/materials/basics/Actions/Actions';
import Container from '@/materials/basics/Container/Container';
import Media from '@/materials/basics/Media/Media';
import Section from '@/materials/basics/Section/Section';
import Navigation from '@/materials/structures/Navigation/Navigation';

import './PageNotFound.scss';

// What the site shows at an address that does not exist, in the site's frame: the logo on top (a link to Home), the
// white panel with Amelia peeking over its edge, one sentence and the way back to Home and the agenda, and a short
// footer line under the panel.

// The logo and name in the bar of the 404 page. The real menu bar and footer are read from the database, which this
// page may not do (see src/app/not-found.tsx), so it has its own fixed bar and footer line.
const BRAND = {
	title: 'Dutch Anime Community',
	src: '/media/dac-logo.svg',
};

const PageNotFound = () => {
	return (
		<div className="page-frame page-not-found">
			<Navigation brand={BRAND} />
			<div className="page-frame-scroll">
				<div
					className="page-panel"
					data-colorset="white"
				>
					<main>
						<Section colorset="white">
							<Container>
								<div className="page-not-found-content">
									<Media
										variant="plain"
										src="/media/amelia-gluurt.webp"
										alt=""
										size={256}
										ratio="1by1"
										className="page-not-found-amelia"
									/>
									<h1 className="title is-h1">Deze pagina bestaat niet.</h1>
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
										className="page-not-found-actions"
									/>
								</div>
							</Container>
						</Section>
					</main>
				</div>
				<p className="body is-small page-not-found-footer">© Dutch Anime Community</p>
			</div>
		</div>
	);
};

export default PageNotFound;
