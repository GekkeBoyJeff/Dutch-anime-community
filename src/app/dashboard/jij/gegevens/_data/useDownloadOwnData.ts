// What: makes one JSON file of everything the signed-in member may read about themselves and puts it in their
// downloads; when that fails a toast says so.
// Why: "Download wat we van je hebben" on "Jij › Gegevens"; its dialog only asks, the page makes the file.
// Use: const download = useDownloadOwnData(); download.mutate(own.id, { onSuccess: () => setIsDownloadOpen(false) });

'use client';

import { useMutation } from '@tanstack/react-query';

import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';

// Everything the member may read about themselves, as one JSON file made in the browser: the profile, internal roles,
// notification choices, notifications and the installs for push. The card token (the secret behind the QR code) is
// left out, so a file that ends up somewhere else cannot be used as the card. Every later module that keeps
// something about a member adds it here.
const downloadOwnData = async (memberId: number) => {
	const supabase = getSupabase();
	const [member, internalRoles, notificationPreferences, notifications, pushSubscriptions] = await Promise.all([
		supabase
			.from('members')
			.select('id, discord_id, discord_name, discord_handle, discord_avatar_url, rank, in_server, display_name, favourite_anime, card_photo, show_on_thank_you_wall, about, card_banner_path, shows_card_banner, created_at')
			.eq('id', memberId)
			.single(),
		// Filtered on the own member: with access to "Beheer" the same select would return everyone's roles.
		supabase.from('member_internal_roles').select('internal_role, granted_at').eq('member_id', memberId),
		supabase.from('notification_preferences').select('kind, push'),
		supabase.from('notifications').select('kind, title, body, href, created_at, read_at'),
		supabase.from('push_subscriptions').select('endpoint, created_at'),
	]);

	for (const result of [member, internalRoles, notificationPreferences, notifications, pushSubscriptions]) {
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

export const useDownloadOwnData = () => useMutation({
	mutationFn: downloadOwnData,
	onError: () => notify({
		type: 'error',
		title: 'Het bestand is niet gemaakt. Probeer het nog eens.',
	}),
});
