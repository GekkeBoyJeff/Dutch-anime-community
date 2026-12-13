'use client';

// AccountDeletedPage is the page after deleting your account ("Jij › Gegevens › Account verwijderen"), at
// /account-verwijderd/: what is gone and what stays, in the frame of the dashboard without its menu, and it signs you
// out and removes the dashboard's copy of your data from the device. It lives outside /dashboard/ because the dashboard
// sends anyone who signs out straight to /login/; on a phone the way back to the site is in a bar at the bottom, where
// the thumb is. It runs in the browser ('use client') because signing out happens there, where the session lives: the
// site is a static export, so there is no server that could do it.

import { useEffect } from 'react';

import { forgetDashboardCopy } from '@/data/dashboardCache';
import { signOutOnThisDevice } from '@/data/me/session';
import Button from '@/materials/basics/Button/Button';
import Media from '@/materials/basics/Media/Media';
import EmptyState from '@/materials/components/EmptyState/EmptyState';

const AccountDeletedPage = () => {
	useEffect(() => {
		signOutOnThisDevice().finally(forgetDashboardCopy);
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
