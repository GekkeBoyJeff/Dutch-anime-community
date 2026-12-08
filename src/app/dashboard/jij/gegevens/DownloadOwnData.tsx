'use client';

// 'use client' makes this component also run in the browser: it keeps the open dialog in state, and makes the file
// there.

import { useState } from 'react';

import { getSupabase } from '@/lib/supabase';
import ListItem from '@/materials/basics/ListItem/ListItem';
import Modal from '@/materials/components/Modal/Modal';
import { notify } from '@/materials/components/Notification/Notification';

// "Download wat we van je hebben" under "Jij › Gegevens": the row that opens the dialog, and the dialog that makes the
// file and puts it in your downloads.

// Everything the member may read about themselves, as one JSON file made in the browser: the profile, internal roles,
// notification choices, notifications and the installs for push. The card token (the secret behind the QR code) is
// left out, so a file that ends up somewhere else cannot be used as the card. Every later module that keeps
// something about a member adds it here.
const downloadOwnData = async (userId: string) => {
	const supabase = getSupabase();
	const member = await supabase
		.from('members')
		.select('id, discord_id, discord_name, discord_handle, discord_avatar_url, rank, in_server, display_name, favourite_anime, card_photo, show_on_thank_you_wall, about, card_banner_path, shows_card_banner, created_at')
		.eq('auth_user_id', userId)
		.single();

	if (member.error) {
		throw member.error;
	}

	const [internalRoles, notificationPreferences, notifications, pushSubscriptions] = await Promise.all([
		// Filtered on the own member: with access to "Beheer" the same select would return everyone's roles.
		supabase.from('member_internal_roles').select('internal_role, granted_at').eq('member_id', member.data.id),
		supabase.from('notification_preferences').select('kind, push'),
		supabase.from('notifications').select('kind, title, body, href, created_at, read_at'),
		supabase.from('push_subscriptions').select('endpoint, created_at'),
	]);

	for (const result of [internalRoles, notificationPreferences, notifications, pushSubscriptions]) {
		if (result.error) {
			throw result.error;
		}
	}

	// RLS returns only the member's own notifications, choices and installs; nobody reads someone else's.
	const file = {
		member: member.data,
		internalRoles: internalRoles.data,
		notificationPreferences: notificationPreferences.data,
		notifications: notifications.data,
		pushSubscriptions: pushSubscriptions.data,
	};
	const url = URL.createObjectURL(new Blob([JSON.stringify(file, null, '\t')], { type: 'application/json' }));
	const link = document.createElement('a');

	link.href = url;
	link.download = 'dac-gegevens.json';
	link.click();
	URL.revokeObjectURL(url);
};

type DownloadOwnDataProps = {
	// Your account's id: the file holds the members row of this account.
	userId: string;
};

const DownloadOwnData = ({ userId }: DownloadOwnDataProps) => {
	const [isOpen, setIsOpen] = useState(false);

	const handleOpen = () => setIsOpen(true);

	const handleDownload = async () => {
		try {
			await downloadOwnData(userId);
			setIsOpen(false);
		} catch {
			notify({
				type: 'error',
				title: 'Het bestand is niet gemaakt. Probeer het nog eens.',
			});
		}
	};

	return (
		<>
			<ListItem
				title="Download wat we van je hebben"
				sub="Een bestand met je kaart, je gegevens en je meldingen"
				icon="download"
				trailingIcon="arrow-right"
				onClick={handleOpen}
			/>
			<Modal
				open={isOpen}
				title="Je gegevens downloaden"
				text="Je krijgt een bestand met je kaart, je gegevens en je meldingen. Het staat meteen in je downloads."
				confirmLabel="Downloaden"
				confirmIcon="download"
				onConfirm={handleDownload}
				onOpenChange={setIsOpen}
			/>
		</>
	);
};

export default DownloadOwnData;
