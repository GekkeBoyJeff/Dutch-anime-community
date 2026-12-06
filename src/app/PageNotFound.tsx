import Actions from '@/materials/basics/Actions/Actions';
import Container from '@/materials/basics/Container/Container';
import Media from '@/materials/basics/Media/Media';
import Section from '@/materials/basics/Section/Section';
import Title from '@/materials/basics/Title/Title';
import SiteFrame from '@/materials/structures/SiteFrame/SiteFrame';

// What the site shows at an address that does not exist, in the site's frame: the logo on top (a link to Home), and in
// the white panel Amelia peeking over its edge, one sentence and the way back to Home and the agenda.

// The logo and name in the bar of the 404 page. The real menu bar and footer are read from the database, which this
// page may not do (see src/app/not-found.tsx), so it has its own fixed bar and no footer.
const BRAND = {
	title: 'Dutch Anime Community',
	src: '/media/dac-logo.svg',
};

const PageNotFound = () => {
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

export default PageNotFound;
