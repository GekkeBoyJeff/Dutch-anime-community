import type { Metadata } from 'next';

import MediaText from '@/materials/contentBlocks/MediaText/MediaText';
import SiteFrame from '@/materials/structures/SiteFrame/SiteFrame';
import { loadPageFrame } from '@/modules/content/data/livePage';
import SignIn from '@/modules/me/components/SignIn/SignIn';

import '@/modules/me/components/SignIn/SignIn.scss';

// "Inloggen", at /login/: signing in with Discord beside the empty member card, then "Tot zo op Discord." for whoever
// is not a member yet. The dashboard sends you here when you are not signed in, with ?terug= to come back.

// The <title> and the description for Google.
export const metadata: Metadata = {
	title: 'Inloggen',
	description: 'Je DAC-kaart, je gegevens en je status in de server, op één plek. Inloggen gaat met je Discord-account.',
};

const LoginPage = async () => {
	// No page of the editor is at /login, so it gets the menu bar and footer of the page above it: Home.
	const frame = await loadPageFrame('/login');

	return (
		<SiteFrame
			navigation={frame.navigation}
			footer={frame.footer}
		>
			<SignIn />
			<MediaText
				colorset="dark"
				heading={{
					label: 'Tot zo',
					title: 'Tot zo op Discord.',
					intro: 'Stel je voor in #welkom. Er zegt altijd iemand hallo terug.',
				}}
				actions={[
					{
						value: 'Word lid',
						url: '/word-lid',
						icon: 'arrow-up-right',
					},
					{
						value: 'Steun DAC',
						url: '/steun-dac',
						variant: 'outline',
					},
				]}
				media={{
					src: '/media/amelia-zwaait.webp',
					alt: '',
				}}
				mediaSize="small"
			/>
		</SiteFrame>
	);
};

export default LoginPage;
