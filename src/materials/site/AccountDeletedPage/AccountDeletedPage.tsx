'use client';

import { useEffect } from 'react';

import { signOutOnThisDevice } from '@/data/me/session';
import Button from '@/materials/basics/Button/Button';
import Media from '@/materials/basics/Media/Media';
import EmptyState from '@/materials/components/EmptyState/EmptyState';

// The page after deleting your account ("Jij › Gegevens › Account verwijderen"), at /account-verwijderd/: it says
// once more, plainly, what is gone and what stays, and signs you out. It lives outside /dashboard/ on purpose: the
// dashboard sends anyone who signs out straight to /login/, and this page must stay on screen after signing out.
// It keeps the frame of the dashboard (the page background, the logo, the white panel) without the menu, because there
// is nothing left to open; on a phone the way back to the site is in a bar at the bottom, where the thumb is.
//
// 'use client' (top of the file): signing out happens in the browser, where the session lives. The site is a static
// export, so there is no server that could do it.
const AccountDeletedPage = () => {
	useEffect(() => {
		signOutOnThisDevice();
	}, []);

	return (
		<div className="account-deleted">
			<title>Je account is verwijderd · Dutch Anime Community</title>

			<header className="account-deleted-bar">
				<Media
					variant="plain"
					src="/media/dac-logo.svg"
					alt=""
					size={40}
					ratio="1by1"
				/>
				<p className="account-deleted-name">Dutch Anime Community</p>
			</header>

			<main
				className="account-deleted-panel"
				data-colorset="white"
			>
				<EmptyState
					size="page"
					icon="success"
					title="Je account is verwijderd"
					text="Je kaart, je aanmeldingen en je gegevens zijn weg. Warns en notities blijven op je Discord-ID staan, zodat de server veilig blijft. Je kunt altijd opnieuw lid worden."
					action={{
						variant: 'outline',
						value: 'Naar de site',
						url: '/',
					}}
				/>
				<div className="account-deleted-bottom">
					<Button
						variant="outline"
						size="small"
						value="Naar de site"
						url="/"
						isWide
					/>
				</div>
			</main>
		</div>
	);
};

export default AccountDeletedPage;
