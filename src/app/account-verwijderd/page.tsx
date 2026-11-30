'use client';

import { useEffect } from 'react';

import { getSupabase } from '@/lib/supabase';
import Button from '@/materials/basics/Button/Button';
import Media from '@/materials/basics/Media/Media';
import EmptyState from '@/materials/dashboard/EmptyState/EmptyState';

import './account-verwijderd.scss';

// The page after deleting your account ("Jij › Gegevens › Account verwijderen"), at /account-verwijderd/: it says
// once more, plainly, what is gone and what stays, and signs you out. It lives outside /dashboard/ on purpose: the
// dashboard sends anyone who signs out straight to /login/, and this page must stay on screen after signing out.
// It keeps the frame of the dashboard (the page background, the logo, the white panel) without the menu, because there
// is nothing left to open; on a phone the way back to the site is in a bar at the bottom, where the thumb is.
//
// 'use client' (top of the file): signing out happens in the browser, where the session lives. The site is a static
// export, so there is no server that could do it.
const AccountDeletedPage = () => {
	// The account and its Auth user are gone already, so only the session in this browser is left to clear. 'local'
	// does exactly that, without asking the Auth server about a user it no longer knows.
	useEffect(() => {
		getSupabase().auth.signOut({ scope: 'local' });
	}, []);

	return (
		<div className="account-deleted">
			{/* React puts this <title> in the page's <head>: a page that runs in the browser cannot set it the Next.js
			way (metadata). */}
			<title>Je account is verwijderd · Dutch Anime Community</title>

			<header className="account-deleted-bar">
				<Media
					variant="plain"
					src="/media/dac-logo.svg"
					alt=""
					size={40}
					ratio="1by1"
					className="account-deleted-logo"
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
				{/* On a phone the same button sits in a bar at the bottom of the screen instead of under the text. */}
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
