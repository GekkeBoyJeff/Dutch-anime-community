'use client';

import { useDashboard } from '@/hooks/useDashboard';
import { isClosedToViewer } from '@/lib/dashboardModules';
import { SCANNER_URL } from '@/lib/urls/buildEventUrls';
import { SEND_ANNOUNCEMENT_URL } from '@/lib/urls/buildNotificationUrls';
import { PICTIONARY_URL } from '@/lib/urls/buildPictionaryUrls';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Icon from '@/materials/basics/Icon/Icon';
import Title from '@/materials/basics/Title/Title';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';

import AppCard from './AppCard/AppCard';

const APPS = [
	{
		media: {
			src: '/media/app-pictionary.webp',
			alt: 'Anime Pictionary: een getekende kraai, de tijd en de hints',
		},
		screen: 'laptop',
		title: 'Anime Pictionary',
		text: 'Iemand tekent een anime, het publiek raadt welke het is.',
		facts: [
			{
				icon: 'presentation',
				text: 'Podium, met publieksscherm',
			},
		],
		url: PICTIONARY_URL,
	},
	{
		media: {
			src: '/media/app-scanner.webp',
			alt: 'Kaart scannen: de camera met een DAC-kaart in het kader',
		},
		screen: 'phone',
		title: 'Kaart scannen',
		text: 'Scan de DAC-kaart van een bezoeker. Het bezoek telt mee voor vandaag.',
		facts: [
			{
				icon: 'smartphone',
				text: 'Telefoon, tablet of laptop',
			},
		],
		url: SCANNER_URL,
	},
	{
		media: {
			src: '/media/app-send-announcement.webp',
			alt: 'Melding versturen: Iedereen gekozen, een titel en een tekst ingevuld',
		},
		screen: 'phone',
		title: 'Melding versturen',
		text: 'Stuur iedereen of een paar rollen een push met je eigen woorden.',
		facts: [
			{
				icon: 'smartphone',
				text: 'Telefoon, tablet of laptop',
			},
		],
		url: SEND_ANNOUNCEMENT_URL,
	},
	{
		media: {
			src: '/media/app-photo-booth.webp',
			alt: 'Fotobooth: de foto met de rand van DAC en een QR-code naar Discord',
		},
		screen: 'laptop',
		title: 'Fotobooth',
		text: 'Een peace-teken en klik: de foto staat meteen in onze Discord.',
		facts: [
			{
				icon: 'camera',
				text: 'Laptop of tablet met camera',
			},
		],
		tag: 'Binnenkort',
	},
];

// Four tiles in a row on a computer, two on a tablet, one under the other on a phone.
const TILE_SPAN = {
	tablet: 6,
	desktop: 3,
};

/**
 * AppsPage is "Apps", at /dashboard/apps/: the tools DAC uses at the stand and on the podium, the same calm tile for
 * every app with a small picture of its screen, for stand-staff and higher (`module_access`). "Melding versturen" is for
 * the Oyabun alone. An app whose address the viewer may not open (the menu's map says which) has no tile. A new app is a
 * tile more: an entry below, with a picture of its screen in public/media; the last tile says how to ask for one.
 */
const AppsPage = () => {
	const dashboard = useDashboard();
	const apps = APPS.filter((app) => !app.url || !isClosedToViewer(dashboard, app.url));

	return (
		<DashboardPage
			className="apps"
			facts={[
				{
					icon: 'layout-grid',
					text: `${apps.length} apps voor op de stand en het podium`,
				},
			]}
		>
			<Columns>
				{apps.map((app) => (
					<Column
						key={app.title}
						span={TILE_SPAN}
					>
						<AppCard {...app} />
					</Column>
				))}
				<Column span={TILE_SPAN}>
					<div className="apps-more">
						<span className="apps-more-icon">
							<Icon name="plus" />
						</span>
						<div className="apps-more-body">
							<Title
								value="Meer apps volgen"
								size={4}
								element="h2"
							/>
							<p className="body is-small apps-more-text">Een idee voor de stand of het podium? Vraag het aan Beheer.</p>
						</div>
					</div>
				</Column>
			</Columns>
		</DashboardPage>
	);
};

export default AppsPage;
